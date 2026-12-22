const {createHmac,timingSafeEqual,randomInt,randomUUID} = require('node:crypto');
const config = require('../club-config.js');

function verifyInitData(value, token, now = Date.now()) {
  if (typeof value !== 'string' || value.length > 12000 || !token) throw Error('AUTH');
  const p = new URLSearchParams(value), keys = [...p.keys()];
  if (new Set(keys).size !== keys.length) throw Error('AUTH');
  const hash = p.get('hash');
  if (!/^[a-f0-9]{64}$/.test(hash || '')) throw Error('AUTH');
  p.delete('hash');
  const message = [...p.entries()].sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0).map(([k,v]) => k+'='+v).join('\n');
  const secret = createHmac('sha256','WebAppData').update(token).digest();
  const expected = createHmac('sha256',secret).update(message).digest();
  if (!timingSafeEqual(expected,Buffer.from(hash,'hex'))) throw Error('AUTH');
  const at = Number(p.get('auth_date')) * 1000;
  if (!Number.isFinite(at) || at > now+60000 || at < now-3600000) throw Error('AUTH');
  let user; try { user = JSON.parse(p.get('user')); } catch { throw Error('AUTH'); }
  if (!Number.isSafeInteger(user?.id) || user.id <= 0 || user.is_bot) throw Error('AUTH');
  return user.id;
}
function storageConfig() {
  return {url:process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL,
    token:process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN};
}
function storageReady() { const c=storageConfig(); return !!(c.url && c.token); }
async function redis(command) {
  if (!storageReady()) throw Error('STORAGE');
  const credentials=storageConfig();
  const url = new URL(credentials.url);
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.upstash.io')) throw Error('STORAGE');
  const response = await fetch(url.origin,{method:'POST',headers:{'Authorization':'Bearer '+credentials.token,'Content-Type':'application/json'},body:JSON.stringify(command),signal:AbortSignal.timeout(8000)});
  if (!response.ok) throw Error('STORAGE');
  const data = await response.json();
  if (data.error) throw Error('STORAGE');
  return data.result;
}
function pickPrize(draw = randomInt(100)) {
  if (!Number.isInteger(draw) || draw < 0 || draw >= 100) throw Error('Invalid draw');
  for (const prize of config.prizes) { if (draw < prize.w) return prize; draw -= prize.w; }
  throw Error('Invalid probabilities');
}

// Every read/grant/spend/result is performed in one Redis transaction.
// CRM keys are written only by a trusted server adapter; never from this public API.
const ledgerScript = `
local ledgerRaw = redis.call('GET', KEYS[1])
local ledger = ledgerRaw and cjson.decode(ledgerRaw) or {grants={},used={},results={},prizes={}}
local crmRaw = redis.call('GET', KEYS[2])
local crm = crmRaw and cjson.decode(crmRaw) or {}
local linked = crm.linked == true
local total = linked and tonumber(crm.completedRentTotal) or 0
if not total or total < 0 then total = 0 end
local levels = cjson.decode(ARGV[3])
local level = levels[1]
for i,lv in ipairs(levels) do
  if i == 1 or (linked and total >= lv.from) then
    ledger.grants['level:'..lv.id] = true
    level = lv
  end
end
local friends = redis.call('SMEMBERS',KEYS[3])
for _,friend in ipairs(friends) do ledger.grants['friend:'..friend] = true end
local available = {}
for source,_ in pairs(ledger.grants) do if not ledger.used[source] then table.insert(available,source) end end
table.sort(available)
local result = nil
local err = nil
if ARGV[1] == 'spin' then
  if ledger.results[ARGV[2]] then result = ledger.results[ARGV[2]]
  elseif #available == 0 then err = 'NO_ATTEMPTS'
  else
    local source = table.remove(available,1)
    result = cjson.decode(ARGV[4])
    result.source = source
    ledger.used[source] = true
    ledger.results[ARGV[2]] = result
    if result.prize.id ~= 'none' then table.insert(ledger.prizes,1,result) end
  end
end
redis.call('SET',KEYS[1],cjson.encode(ledger))
return cjson.encode({error=err,result=result,state={n=#available,level=level.id,disc=level.disc,linked=linked,rent=linked and total or cjson.null,confirmedFriends=#friends,prizes=ledger.prizes}})
`;

// A referral is accepted only before the friend's first registration in this service.
const referralScript = `
if KEYS[1] == KEYS[2] then return 0 end
if redis.call('EXISTS',KEYS[1]) == 1 or redis.call('EXISTS',KEYS[2]) == 0 then return 0 end
return redis.call('SET',KEYS[3],ARGV[1],'NX') and 1 or 0
`;
async function recordReferral(friendId, referrerId) {
  if (!storageReady() || !Number.isSafeInteger(friendId) || !Number.isSafeInteger(referrerId) || friendId<=0 || referrerId<=0) return;
  return redis(['EVAL',referralScript,3,`pd:club:${friendId}`,`pd:club:${referrerId}`,`pd:referrer:${friendId}`,JSON.stringify({referrerId,at:Date.now()})]);
}
// Call only from the future RentProg adapter after updating the verified CRM snapshot.
// Replaying a webhook cannot credit the same friend twice (SADD).
const qualificationScript = `
local refRaw = redis.call('GET',KEYS[1])
local crmRaw = redis.call('GET',KEYS[2])
if not refRaw or not crmRaw then return 0 end
local ref = cjson.decode(refRaw)
local crm = cjson.decode(crmRaw)
if crm.linked ~= true or not tonumber(crm.firstCompletedAt) or tonumber(crm.firstCompletedAt) < ref.at then return 0 end
if not tonumber(crm.completedRentTotal) or tonumber(crm.completedRentTotal) <= 0 then return 0 end
return redis.call('SADD','pd:qualified:'..tostring(ref.referrerId),ARGV[1])
`;
async function qualifyReferral(friendId) {
  if (!Number.isSafeInteger(friendId) || friendId<=0) throw Error('Invalid user');
  return redis(['EVAL',qualificationScript,2,`pd:referrer:${friendId}`,`pd:crm:${friendId}`,String(friendId)]);
}

// Deployment check uses an isolated random namespace, never a customer's ledger.
async function verifyStorage() {
  if (!storageReady()) throw Error('Club storage is not configured');
  const prefix='pd:health:'+randomUUID(), keys=[prefix+':ledger',prefix+':crm',prefix+':friends'];
  const sample=JSON.stringify({prize:config.prizes[0],code:'',at:Date.now(),exp:Date.now()});
  const run=async(action,id='health-request-0001')=>{
    const data=JSON.parse(await redis(['EVAL',ledgerScript,3,...keys,action,id,JSON.stringify(config.levels),sample]));
    await redis(['EXPIRE',keys[0],60]);
    return data;
  };
  try {
    if ((await run('status')).state.n!==1) throw Error('Initial club balance check failed');
    const results=await Promise.all([run('spin'),run('spin')]);
    if (!results.every(r=>r.result?.source==='level:BRONZE' && r.state.n===0)) throw Error('Club request retry check failed');
    if ((await run('status')).state.n!==0) throw Error('Club balance persistence check failed');
    if ((await run('spin','health-request-0002')).error!=='NO_ATTEMPTS') throw Error('Club repeat attempt check failed');
    return true;
  } finally { await redis(['DEL',...keys]); }
}

async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if (req.method !== 'POST') { res.setHeader('Allow','POST'); return res.status(405).end(); }
  let body;
  try { body = typeof req.body==='string' ? JSON.parse(req.body) : req.body; } catch { return res.status(400).json({error:'Некорректный запрос'}); }
  let id;
  try { id = verifyInitData(body?.initData,process.env.BOT_TOKEN); } catch { return res.status(401).json({error:'Откройте приложение заново через бота Telegram.'}); }
  if (!['status','spin'].includes(body.action)) return res.status(400).json({error:'Неизвестное действие'});
  if (!storageReady()) return res.status(503).json({error:'Сервис призов готовится к запуску. Попытки будут доступны после подключения базы данных.'});
  if (body.action==='spin' && !/^[a-zA-Z0-9-]{16,80}$/.test(body.requestId || '')) return res.status(400).json({error:'Некорректный номер попытки'});
  try {
    const prize = pickPrize(), result = {prize,code:prize.id==='none'?'':'PD-'+randomUUID().toUpperCase(),at:Date.now(),exp:Date.now()+30*864e5};
    const raw = await redis(['EVAL',ledgerScript,3,`pd:club:${id}`,`pd:crm:${id}`,`pd:qualified:${id}`,body.action,body.requestId || '',JSON.stringify(config.levels),JSON.stringify(result)]);
    const data = JSON.parse(raw);
    data.state.rent = data.state.linked ? data.state.rent : null;
    data.state.prizes = Array.isArray(data.state.prizes) ? data.state.prizes : [];
    if (data.error==='NO_ATTEMPTS') return res.status(409).json({error:'Нет доступных попыток',state:data.state});
    return res.status(200).json(data);
  } catch { return res.status(503).json({error:'Не удалось получить состояние попытки. Повторите запрос: уже сохранённый результат не изменится.'}); }
}
module.exports = handler;
module.exports.recordReferral = recordReferral;
module.exports.qualifyReferral = qualifyReferral;
module.exports.verifyStorage = verifyStorage;
module.exports.test = {verifyInitData,pickPrize,ledgerScript,referralScript,qualificationScript};
