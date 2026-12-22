const { createHmac, timingSafeEqual } = require('node:crypto');
module.exports = async function handler(req, res) {
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).end();}
 const token=process.env.BOT_TOKEN;
 if(!token)return res.status(503).end();
 const secret=createHmac('sha256',token).update('primedrive2-telegram-webhook-v1').digest('hex');
 const given=req.headers['x-telegram-bot-api-secret-token'];
 if(typeof given!=='string'||Buffer.byteLength(given)!==secret.length||!timingSafeEqual(Buffer.from(given),Buffer.from(secret)))return res.status(403).end();
 try{
 const u=typeof req.body==='string'?JSON.parse(req.body):req.body;
 if(!u||!Number.isSafeInteger(u.update_id))return res.status(400).end();
 const m=u.message;
 if(m?.chat?.type==='private'&&/^\/start(?:@PrimeDrivespb_bot)?(?:\s|$)/i.test(m.text||'')){
 const referral=(m.text||'').match(/^\/start(?:@PrimeDrivespb_bot)?\s+ref_(\d+)\s*$/i);
 if(referral&&m.from?.id===m.chat.id){
   try{await require('./club.js').recordReferral(m.from.id,Number(referral[1]));}catch{/* Keep /start available during a storage outage. */}
 }
 const r=await fetch('https://api.telegram.org/bot'+token+'/sendMessage',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chat_id:m.chat.id,text:'Добро пожаловать в Prime Drive Club! Нажмите кнопку ниже, чтобы открыть приложение и выбрать автомобиль.',reply_markup:{inline_keyboard:[[{text:'Открыть приложение',web_app:{url:'https://primedrive2.vercel.app/'}}]]}}),signal:AbortSignal.timeout(8000)});
 const data=await r.json();if(!r.ok||!data.ok)throw Error('sendMessage failed');
 }
 return res.status(200).json({ok:true});
 }catch{return res.status(502).json({error:'Unable to process update'});}
};
