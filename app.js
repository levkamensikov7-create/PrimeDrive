'use strict';
/* ===== 1. TELEGRAM ===== */
const tg = window.Telegram && window.Telegram.WebApp;
try { tg.ready(); tg.expand(); tg.setHeaderColor('#000000'); tg.setBackgroundColor('#000000'); tg.disableVerticalSwipes && tg.disableVerticalSwipes(); } catch (e) {}
const hap = (t = 'light') => { try { tg.HapticFeedback.impactOccurred(t); } catch (e) {} };
const tick = () => { try { tg.HapticFeedback.selectionChanged(); } catch (e) {} };
const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fmt = n => Math.round(n).toLocaleString('ru-RU').replace(/\u00a0/g, ' ') + ' ₽';
const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dt = x => new Date(x).toLocaleDateString('ru-RU');

/* ===== 2. CONFIG: сюда подставляются реальные данные ===== */
const CONFIG = {
  manager: 'cashhprime',            // ← username менеджера в Telegram
  bot: 'PrimeDrivespb_bot',         // ← username бота (для реферальных ссылок)
  deposit: 10000,
  levels: CLUB_CONFIG.levels,
  prizes: CLUB_CONFIG.prizes,
  classes: ['Premium', 'Sport', 'SUV', 'Business', 'Минивэн'],
  cars: [                           // ← автопарк. photos — галерея, frames — кадры для обзора (чем больше кадров по кругу, тем плавнее)
    { id: 1, name: 'BMW i5 G60', cls: 'Business', price: 12000, dep: 10000, // ← уточнить комплектацию и залог; цена от клиента
      desc: ['Сдержанный силуэт бизнес-седана, выразительный свет и характер новой эпохи. BMW i5 G60 — для тех, кто ценит стиль без лишних слов.'],
      photos: [3, 4, 5, 1, 8, 2, 7, 6].map(n => `img/i5g60-${n}.jpg`), frames: [3, 5, 1, 8].map(n => `img/i5g60-${n}.jpg`), loop: false, busy: [] },
    { id: 2, name: 'Cadillac Lyriq', cls: 'SUV', price: 15000, dep: 10000, // ← мощность, привод и залог уточнить; цена и разгон от клиента
      desc: ['Архитектурные линии, эффектный световой рисунок и американский размах. Cadillac Lyriq превращает обычный выезд в особенный повод.'],
      photos: [1, 2, 3, 6, 4, 5].map(n => `img/lyriq-${n}.jpg`), frames: [1, 3, 2, 6].map(n => `img/lyriq-${n}.jpg`), loop: false, busy: [] },
    { id: 3, name: 'BMW 5 G30', cls: 'Business', price: 9500, dep: 10000, // ← мощность, разгон, привод и залог уточнить (мои заглушки); цена от клиента
      desc: ['Классические пропорции BMW и строгий деловой стиль. G30 одинаково уместен у входа в отель, на важной встрече и в путешествии выходного дня.'],
      photos: [2, 3, 1, 4, 6, 5].map(n => `img/bmw5-${n}.jpg`), frames: [2, 3, 1].map(n => `img/bmw5-${n}.jpg`), loop: false, busy: [] },
    { id: 4, inquiryOnly: true, price: 12000, name: 'BMW i5 G60 удлинённый', cls: 'Business', desc: ['Элегантность G60 в удлинённом силуэте: больше визуального размаха и представительного характера. Для встреч и поездок с особым настроением.'], photos: ['img/bmw-g60.jpg'] },
    { id: 5, inquiryOnly: true, price: 14000, name: 'BMW iX', cls: 'SUV', desc: ['Смелая геометрия, крупные формы и современная эстетика BMW. iX — выразительный акцент в городском пейзаже и в кадре вашего путешествия.'], photos: ['img/bmw-ix.jpg'] },
    { id: 6, inquiryOnly: true, price: 9500, name: 'BMW 5 Series F10', cls: 'Business', desc: ['Узнаваемые линии пятой серии и уверенная классика BMW. F10 — красивый выбор для делового дня, вечернего выезда и знакомства с городом.'], photos: ['img/bmw-f10.jpg'] },
    { id: 7, inquiryOnly: true, price: 14000, name: 'Mercedes-Benz EQS AMG', cls: 'Premium', desc: ['Плавный силуэт, выразительная оптика и акценты AMG. Mercedes-Benz EQS — современный образ представительского автомобиля для особенных поездок.'], photos: ['img/mercedes-eq.jpg'] },
    { id: 8, name: 'Mercedes-Benz Vito Maybach', cls: 'Минивэн', desc: ['Сдержанный чёрный кузов и уютная атмосфера салона. Vito Maybach — для совместных поездок, встреч гостей и маршрутов, которые хочется разделить.'], photos: ['img/mercedes-v.jpg'] },
    { id: 9, inquiryOnly: true, price: 20000, name: 'Audi RS e-tron GT', cls: 'Sport', desc: ['Низкий силуэт, широкая посадка и стремительные линии Audi. RS e-tron GT делает каждый выезд заметным — ещё до начала движения.'], photos: ['img/audi-etron-gt.jpg'] },
    { id: 10, name: 'Maserati Levante', cls: 'SUV', desc: ['Итальянские пропорции, фирменный трезубец и спортивный силуэт. Maserati Levante добавляет характер и настроение даже знакомому маршруту.'], photos: ['img/maserati-levante.jpg'] }],
  packages: [
    {id:'wedding',icon:'heart',t:'Свадьба',d:'Автомобили для вашего торжества'},
    {id:'weekend',icon:'sun',t:'Выходные',d:'Аренда автомобиля на выходные'},
    {id:'gift',icon:'gift',t:'Подарок',d:'Подарочный сертификат на аренду'}],
  texts: {
    terms: ['Условия программы', CLUB_CONFIG.rules],
    rent: ['Условия аренды', 'Доступность, окончательную стоимость и условия подтверждает менеджер. Залог — 10 000 ₽.'],
    faq: ['Вопросы и ответы', 'Чтобы оставить заявку, выберите автомобиль и даты, затем перейдите в чат менеджера и отправьте подготовленное сообщение. Ярослав подтвердит доступность, стоимость и порядок оплаты.']
  }
};

/* ===== 3. ДАННЫЕ: финансовые сведения только после подключения CRM ===== */
// initDataUnsafe используется только для приветствия, не для авторизации и доступа к CRM.
const rawUser = tg?.initDataUnsafe?.user || {};
const U = { first_name: esc(rawUser.first_name || 'Гость'), last_name: esc(rawUser.last_name || ''), username: esc(rawUser.username || '') };
const DB = { rent: 0, since: null, attempts: 0, nextSpin: 0, birthday: '', prizes: [], sound: false, bookings: [], active: {}, notif: {}, offers: [], hist: [] };
const API = {
  async getProfile() { return { name: [U.first_name,U.last_name].filter(Boolean).join(' '), first: U.first_name, user: U.username, photo: '', num: 'Не привязана', rent: 0, i: -1, lv: { id: 'Не определён', disc: 0, perks: [] }, nx: null, left: 0, pct: 0, since: null }; },
  async getSpinState() { return getClubState(); },
  async spinRoulette(requestId) { return clubRequest('spin',requestId); },
  async getMyPrizes() { return (await getClubState()).prizes; },
  async getCars(f = {}) {
    const cars = CONFIG.cars.filter(c => (!f.cls || c.cls === f.cls) && (!f.seats || c.seats == null || c.seats >= Number(f.seats)));
    if (f.sort) cars.sort((a,b) => a.price == null || b.price == null ? Number(a.price == null)-Number(b.price == null) : f.sort==='asc' ? a.price-b.price : b.price-a.price);
    return cars;
  },
  async getBookings() { return []; },
  async getOffers() { return CLUB_CONFIG.offers; },
  async getPackages() { return CONFIG.packages; },
  async getHistory() { return []; },
  async getRating() { return {top:[],me:null}; }
};

// Local storage contains only a pending request ID, never a balance or a prize.
let clubCache = null, clubLoading = null;
const pendingKey = 'pd-pending-spin-' + String(rawUser.id || 'guest');
let pendingMemory = '';
function pendingSpin(value) {
  try { if(value!==undefined) value ? localStorage.setItem(pendingKey,value) : localStorage.removeItem(pendingKey); return value===undefined ? localStorage.getItem(pendingKey)||pendingMemory : value; }
  catch { if(value!==undefined) pendingMemory=value; return pendingMemory; }
}
async function clubRequest(action, requestId) {
  const response = await fetch('/api/club',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,requestId,initData:tg?.initData||''}),signal:AbortSignal.timeout(12000)});
  let data; try { data = await response.json(); } catch { throw new Error('Сервис призов готовится к запуску. Попробуйте позже.'); }
  if(!response.ok) { if(data.state) clubCache={...data.state,prizes:Array.isArray(data.state.prizes)?data.state.prizes:[],ready:true,at:Date.now()}; if(response.status===409)pendingSpin(''); throw new Error(data.error||'Сервис временно недоступен'); }
  if(data.state) clubCache={...data.state,prizes:Array.isArray(data.state.prizes)?data.state.prizes:[],ready:true,at:Date.now()};
  return data;
}
async function getClubState(force = false) {
  if(!tg?.initData) return {n:0,prizes:[],ready:false,message:'Откройте мини-апп через Telegram, чтобы получить персональные попытки.'};
  if(!force && clubCache && Date.now()-clubCache.at<10000) return clubCache;
  if(!clubLoading) clubLoading=clubRequest('status').then(()=>clubCache).catch(e=>({n:0,prizes:[],ready:false,message:e.name==='TimeoutError'?'Сервис временно не отвечает. Попробуйте позже.':e.message})).finally(()=>clubLoading=null);
  return clubLoading;
}
/* ===== 4. ИКОНКИ (линейные, в стиле Lucide) ===== */
const P = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', layers: 'm12 2 10 5-10 5L2 7z M2 17l10 5 10-5 M2 12l10 5 10-5',
  car: 'M5 17H3v-5l2-5h14l2 5v5h-2 M3 12h18 M9 17h6 M5 17a2 2 0 1 0 4 0 M15 17a2 2 0 1 0 4 0', user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  map: 'M9 3 3 5v16l6-2 6 2 6-2V3l-6 2z M9 3v16 M15 5v16', file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 13h8 M8 17h8',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3 M12 17h.01', chev: 'm9 18 6-6-6-6', copy: 'M9 9h11v11H9z M5 15H4V4h11v1',
  send: 'm22 2-7 20-4-9-9-4z M22 2 11 13', lock: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4', gift: 'M3 8h18v4H3z M5 12v9h14v-9 M12 8v13 M12 8c-3 0-5-1-5-3s3-2 5 3c2-5 5-5 5-3s-2 3-5 3',
  check: 'M20 6 9 17l-5-5', cal: 'M3 5h18v16H3z M3 10h18 M8 3v4 M16 3v4', trophy: 'M8 21h8 M12 17v4 M7 4h10v5a5 5 0 0 1-10 0z M7 6H4v2a3 3 0 0 0 3 3 M17 6h3v2a3 3 0 0 1-3 3',
  tag: 'M3 3h8l10 10-8 8L3 11z M7.5 7.5h.01', sound: 'M11 5 6 9H2v6h4l5 4z M16 9a4 4 0 0 1 0 6 M19 6a8 8 0 0 1 0 12', ticket: 'M3 7h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4z M13 7v12', arrow: 'M5 12h14 M13 6l6 6-6 6', heart: 'M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z', sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M12 1v3 M12 20v3 M4.2 4.2l2.1 2.1 M17.7 17.7l2.1 2.1 M1 12h3 M20 12h3 M4.2 19.8l2.1-2.1 M17.7 6.3l2.1-2.1'
};
const I = (n, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${P[n].split(' M').map((d, k) => `<path d="${k ? 'M' : ''}${d}"/>`).join('')}</svg>`;
const logo = () => `<div class="mono">PD</div><div class="logo"><b>PRIME</b> <i>DRIVE</i><small>CLUB</small></div>`;
const avatar = p => p.photo ? `<img class="av" src="${p.photo}" alt="">` : `<div class="av">${(p.first || 'P')[0]}</div>`;
const carArt = (i = 1, t = 3, c) => c && c.photos[i - 1] ? `<div class="car"><img src="${c.photos[i - 1]}" alt="${c.name}" loading="lazy" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover"><span class="cnt">${i}/${t}</span></div>` : `<div class="car"><svg viewBox="0 0 200 100" width="100%" fill="none" stroke="#D4AF37" stroke-width="2" stroke-linecap="round"><text x="100" y="62" font-size="70" fill="#D4AF37" opacity=".08" stroke="none" text-anchor="middle" font-family="Russo One,sans-serif">PD</text><path d="M14 74v-10q0-6 8-8l26-7 20-15q4-3 9-3h42q7 0 12 5l16 13 24 6q6 2 6 9v10 M30 74h14 M66 74h68 M156 74h14 M30 56h140"/><circle cx="55" cy="74" r="11"/><circle cx="145" cy="74" r="11"/></svg><span class="cnt">${i}/${t}</span></div>`;
const empty = (ic, t, d) => `<div class="empty">${I(ic, 32)}<h3>${t}</h3><p>${d}</p></div>`;
const dur = ms => { if (ms <= 0) return '00:00:00'; const s = ms / 1000, d = Math.floor(s / 86400), p = n => String(Math.floor(n)).padStart(2, '0'); return (d ? d + ' д ' : '') + p(s % 86400 / 3600) + ':' + p(s % 3600 / 60) + ':' + p(s % 60); };
const bk = () => tg?.initData ? '' : `<button class="btn" data-a="back" style="width:auto;padding:0 16px;margin:0 0 16px">Назад</button>`;
const mini = () => `<div class="row sp"><b class="f">Prime Drive Club</b><span class="gold-i">${I('layers')}</span></div><p class="hint" style="margin-top:8px">История аренд и персональная скидка появятся после привязки к CRM.</p>`;
const managerButton = () => `<button class="btn p" data-a="mgr">${I('send')} Написать менеджеру</button>`;
const unavailable = (title, text) => ({html: `${bk()}<h1>${title}</h1><div class="card" style="margin-top:16px"><p class="mut">${text}</p>${managerButton()}</div>`});
/* ===== 5. ЭКРАНЫ ===== */
const S = { tab: 'home', stack: [], rot: 0, spin: 0, tok: 0, f: {} };
const VIEWS = {};
VIEWS.home = async () => {
  const [p, o] = await Promise.all([API.getProfile(), API.getOffers()]);
  return { html: `<div class="hd">${logo()}${avatar(p)}</div><p class="mut">Рады вас видеть,</p><h1>${p.first}</h1>
  <button class="card glow tier" data-a="tab" data-v="club" style="width:100%;text-align:left;margin-top:16px;color:#fff;cursor:pointer">${mini(p)}</button>
  <h2>Выберите автомобиль</h2><div class="card trip"><img src="${CONFIG.cars[0].photos[0]}" alt=""><h3 style="margin:8px 0">Автомобиль на любой случай</h3><p class="mut">Выберите машину и даты. Доступность, стоимость и порядок оплаты подтвердит менеджер.</p>
  <button class="btn p" data-a="tab" data-v="cars">Подобрать автомобиль ${I('arrow', 18)}</button><button class="btn" data-a="go" data-v="bookings">Мои заявки</button></div>
  <div class="g2"><button class="tile" data-a="tab" data-v="cars"><span class="gold-i">${I('car')}</span>Аренда</button><button class="tile" data-a="go" data-v="routes"><span class="gold-i">${I('map')}</span>Маршруты</button>
  <button class="tile" data-a="go" data-v="info" data-k="rent"><span class="gold-i">${I('file')}</span>Условия</button><button class="tile" data-a="go" data-v="info" data-k="faq"><span class="gold-i">${I('help')}</span>Вопросы и ответы</button></div>
  <div class="card glow row" style="gap:16px"><div class="wheelmini"><span>PD</span></div><div style="flex:1"><h3>Рулетка призов</h3><p class="hint">По одной попытке за уровень и за первую аренду приглашённого друга.</p><button class="btn p" data-a="go" data-v="roulette">Открыть рулетку</button></div></div>
  <h2>Пакеты услуг</h2>${pkgRows()}
  <h2>Акции для участников</h2>${offersHtml(o)}`, after: bars };
};
const pkgRows = () => CONFIG.packages.map(x => `<button class="li" data-a="go" data-v="pkg" data-id="${x.id}"><span class="gold-i">${I(x.icon, 28)}</span><span style="flex:1"><b>${x.t}</b><br><span class="hint">${x.d}</span></span>${I('chev')}</button>`).join('');
const offersHtml = o => o.length ? `<section class="offers" aria-label="Акции для участников"><div class="hs" tabindex="0" aria-label="Карточки акций">${o.map(x => `<div class="card glow"><span class="gold-i">${I('tag')}</span><h3 style="margin:8px 0">${x.t}</h3><p class="mut">${x.d}</p><p class="hint" style="margin-top:12px">Даты, доступность и условия подтвердит менеджер. Не суммируется с другими скидками.</p>
  <button class="btn p" data-a="offer" data-id="${x.id}">Воспользоваться предложением</button></div>`).join('')}</div>${o.length > 1 ? '<div class="offer-nav"><button type="button" class="btn" data-a="offerPrev" aria-label="Предыдущая акция">←</button><span class="hint" data-offer-count aria-live="polite">1 / ' + o.length + '</span><button type="button" class="btn" data-a="offerNext" aria-label="Следующая акция">→</button></div>' : ''}</section>`
  : empty('tag', 'Акций пока нет', 'Актуальные предложения уточните у менеджера.');
const bars = () => requestAnimationFrame(() => document.querySelectorAll('.bar i').forEach(e => e.style.width = e.dataset.w + '%'));

VIEWS.club = async () => {
  const [p,sp,o] = await Promise.all([API.getProfile(),getClubState(),API.getOffers()]);
  return {html: `<div class="hd">${logo()}</div><h1>Club</h1><p class="mut" style="margin-bottom:16px">Карта участника и ваш прогресс</p>
  <div class="float"><div class="c3" id="c3"><div class="inner"><div class="face"><div class="logo"><b>PRIME</b> <i>DRIVE</i></div><div class="f gold" style="font-size:24px;margin-top:24px">${sp.ready?sp.level:'CLUB'}</div><div style="margin-top:12px">${p.name}</div><p class="hint">${sp.linked?'Карта клиента привязана':'История CRM ещё не привязана'}</p><div class="wm">PD</div></div></div></div></div>
  <div class="card"><div class="mut">Сумма аренд</div><div class="num" style="margin-top:8px">${sp.linked?fmt(sp.rent):'0 ₽'}</div><p class="hint" style="margin-top:8px">${sp.linked?'Подтверждённая сумма завершённых аренд из CRM.':'История из RentProg ещё не загружена. Это значение не подтверждает наличие или отсутствие прошлых аренд. После подключения CRM здесь появятся ваши данные.'}</p></div>
  <h2>Уровни клуба</h2>${levelsHtml(sp)}
  <div class="card"><h3>Рулетка призов</h3><p class="mut" style="margin-top:8px">${sp.ready?`Доступно попыток: ${sp.n}`:'Попытки сохраняются на сервере. Сервис готовится к запуску.'}</p><button class="btn p" data-a="go" data-v="roulette">Открыть рулетку</button><button class="btn" data-a="go" data-v="odds">Условия и вероятности</button></div>
  <h2>История прогресса</h2>${empty('file','История пока недоступна','Данные появятся после подключения CRM.')}
  <h2>Акции для участников</h2>${offersHtml(o)}`,after:bindCard};
};

function levelsHtml(sp = {}) {
  return `<div class="levels-grid">${CONFIG.levels.map(l=>`<div class="card level-detail ${sp.level===l.id?'current':''}"><div class="f gold">${l.id}</div><div class="num" style="margin:8px 0">${l.disc}%</div><p class="hint">${l.from?`От ${fmt(l.from)} завершённых аренд`:'При вступлении в клуб'}</p><p class="hint" style="margin-top:8px">1 попытка за уровень</p>${sp.level===l.id?'<span class="badge">Ваш уровень</span>':''}</div>`).join('')}</div><p class="hint">Скидка уровня действует на стоимость аренды и не складывается с другими скидками. Silver, Gold и Diamond определяются по подтверждённой сумме завершённых аренд из CRM.</p>`;
}
VIEWS.roulette = async () => {
  const sp=await getClubState();
  return {html:`${bk()}<h1>Рулетка призов</h1><p class="mut" style="margin:8px 0 16px">${sp.ready?`Доступно попыток: <b class="gold">${sp.n}</b>`:esc(sp.message)}</p>
    <div class="wh"><div class="ptr" id="ptr"></div><canvas id="wc" aria-label="Рулетка призов"></canvas><div class="hub">PD</div></div>
    <button class="btn p" id="sb" data-a="spin" ${!sp.ready || (!sp.n&&!pendingSpin())?'disabled':''}>${pendingSpin()?'Получить результат попытки':'Крутить бесплатно'}</button><p class="hint" style="margin-top:8px">Ценные призы редкие. Шанс остаться без приза — 65%. Размеры секторов соответствуют вероятностям.</p>
    <div class="g2"><button class="btn" data-a="go" data-v="prizes">Мои призы</button><button class="btn" data-a="go" data-v="odds">Условия и вероятности</button></div>
    <div class="card" style="margin-top:16px"><h3>Как получить попытку</h3><p class="mut" style="margin-top:8px">По одной за Bronze, Silver, Gold и Diamond. Ещё одна — после первой завершённой аренды каждого нового приглашённого друга.</p><p class="hint" style="margin-top:8px">Перезапуск приложения не добавляет попыток. Еженедельного пополнения нет.</p><button class="btn" data-a="invite" ${sp.ready?'':'disabled'}>Пригласить друга</button></div>`,after(){drawWheel();}};
};
VIEWS.prizes = async () => {
  const sp=await getClubState();
  return {html:`${bk()}<h1>Мои призы</h1><div style="height:16px"></div>${!sp.ready?`<p class="mut">${esc(sp.message)}</p>`:sp.prizes.length?sp.prizes.map(r=>`<div class="card"><h3>${esc(r.prize.t)}</h3><p class="gold" style="margin-top:8px;overflow-wrap:anywhere">${esc(r.code)}</p><p class="hint" style="margin-top:8px">${r.exp>Date.now()?`Действует до ${dt(r.exp)}`:'Срок действия истёк'}</p><button class="btn" data-a="prizeContact" data-code="${esc(r.code)}">Уточнить использование</button></div>`).join(''):empty('gift','Призов пока нет','Выигранные призы и сроки действия появятся здесь.')}`};
};
VIEWS.odds = async () => ({html:`${bk()}<h1>Условия и вероятности</h1><div class="card" style="margin-top:16px">${CONFIG.prizes.map(p=>`<div class="row sp" style="padding:10px 0"><span>${p.t}</span><b class="gold">${p.w}%</b></div>`).join('')}</div><p class="mut">${CLUB_CONFIG.rules}</p><p class="hint" style="margin-top:12px">Каждая попытка независима. Результат выбирает сервер до анимации. Небольшой шанс не гарантирует выигрыш за определённое число попыток.</p>`});
VIEWS.rating = async () => unavailable('Рейтинг клуба','Рейтинг появится после подключения подтверждённой истории аренд.');

VIEWS.info = async k => { const t = CONFIG.texts[k]; return { html: `${bk()}<h1>${t[0]}</h1><div class="card" style="margin-top:16px"><p class="mut">${t[1]}</p></div>` }; };
VIEWS.routes = async () => ({ html: `${bk()}<h1>Маршруты</h1><div style="height:16px"></div>${empty('map', 'Маршруты в разработке', 'Готовим подборки красивых дорог. Сообщим в Telegram, когда они будут готовы.')}` });

const requestCard = c => `<button class="card request" data-a="go" data-v="car" data-id="${c.id}">
  <img src="${c.photos[0]}" alt="" loading="lazy">
  <div class="row sp"><h3>${c.name}</h3><span class="badge">${c.cls}</span></div>
  <p class="mut" style="margin:10px 0">${c.desc[0]}</p><div class="row sp gold"><b>${c.price == null ? 'Цена по запросу' : fmt(c.price) + ' / сутки'}</b>${I('arrow', 18)}</div><p class="hint" style="margin-top:8px">Залог ${fmt(CONFIG.deposit)}</p></button>`;
VIEWS.cars = async () => {
  const f = S.f, l = await API.getCars(f);
  return { html: `<div class="hd">${logo()}</div><h1>Аренда авто</h1><button class="li" data-a="go" data-v="packages"><span class="gold-i">${I('gift', 22)}</span><span style="flex:1">Пакеты услуг: свадьба, выходные, подарок</span>${I('chev')}</button>${CONFIG.cars.length > 1 ? `<div class="chips" style="margin-top:16px">${['', ...CONFIG.classes.filter(k => CONFIG.cars.some(c => c.cls === k))].map(c => `<button class="chip ${(f.cls || '') === c ? 'on' : ''}" data-a="flt" data-k="cls" data-v="${c}">${c || 'Все'}</button>`).join('')}</div>
  <div class="g2" style="margin-bottom:16px"><select data-a="sel" data-k="sort"><option value="">Сортировка</option><option value="asc" ${f.sort === 'asc' ? 'selected' : ''}>Цена по возрастанию</option><option value="desc" ${f.sort === 'desc' ? 'selected' : ''}>Цена по убыванию</option></select>
  </div>
  ` : '<div style="height:16px"></div>'}
  ${l.length ? l.map(c => (c.price == null || c.inquiryOnly) ? requestCard(c) : `<button class="card" data-a="go" data-v="car" data-id="${c.id}" style="width:100%;text-align:left;color:#fff;cursor:pointer">${carArt(1, c.photos.length || 10, c)}<div class="row sp" style="margin-top:8px"><h3>${c.name}</h3><span class="badge">По запросу</span></div><p class="mut" style="margin:10px 0">${c.desc[0]}</p>${c.tease ? `<p class="mut" style="margin:8px 0">${c.tease}</p>` : ''}<div class="row sp"><b class="gold">${fmt(c.price)} / сутки</b><span class="hint">Залог ${fmt(CONFIG.deposit)}</span></div></button>`).join('') : empty('car', 'Под фильтры ничего не подошло', 'Ослабьте условия, и автомобили вернутся в список.')}` };
};
const busyNow = () => false;
VIEWS.car = async id => {
  const c = CONFIG.cars.find(x => x.id == id);
  if (!c) return unavailable('Автомобиль не найден','Вернитесь в каталог или напишите менеджеру.');
  if (c.price == null || c.inquiryOnly) return { html: `${bk()}<img class="car" src="${c.photos[0]}" alt="${c.name}">
    <h1 style="margin-top:16px;font-size:20px">${c.name}</h1><p class="mut">${c.cls}</p><div class="card" style="margin-top:16px"><p>${c.desc[0]}</p></div>
    <div class="card" style="margin-top:16px"><h3 class="gold">${c.price == null ? 'Цена по запросу' : fmt(c.price) + ' / сутки'}</h3><p class="hint" style="margin-top:12px">Залог ${fmt(CONFIG.deposit)}</p>
    <button class="btn p" data-a="mgr" data-id="${c.id}">${I('send')} Написать менеджеру</button></div>` };
  return { html: `${bk()}${c.frames && c.frames.length ? `<div class="card" id="v360" style="padding:0;overflow:hidden;touch-action:pan-y;user-select:none;cursor:grab"><div class="car"><img id="v3i" src="${c.frames[0]}" alt="" draggable="false" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover"><span class="cnt">Обзор</span></div><p class="hint" style="padding:8px 16px">Двигайте фото пальцем, чтобы осмотреть машину</p></div>` : ''}
  ${c.frames?.length && c.photos.length ? `<div class="thumbs">${c.photos.map((src,i)=>`<button type="button" aria-pressed="${src===c.frames[0]}"><img src="${src}" alt="${c.name} ${i+1}/${c.photos.length}"></button>`).join('')}</div>` : `<div class="gal">${(c.photos.length ? c.photos : [1, 2, 3]).map((_, i, a) => carArt(i + 1, a.length, c)).join('')}</div>`}<h1 style="margin-top:16px;font-size:20px">${c.name}</h1><p class="mut">${c.cls}</p>
  <div class="spec"><div><span class="hint">Цена за сутки, от</span><b class="gold">${fmt(c.price)}</b></div><div><span class="hint">Залог</span><b>${fmt(CONFIG.deposit)}</b></div></div>
  ${c.desc ? `<h2>Об автомобиле</h2><div class="card g8">${c.desc.filter(Boolean).map(t => `<p>${t}</p>`).join('')}</div>` : ''}
  <h2>Доступность</h2><div class="card"><span class="mut">Свободные даты и окончательную стоимость подтвердит менеджер.</span></div>
  <p class="hint">${CONFIG.texts.rent[1]}</p><button class="btn p" data-a="go" data-v="book" data-id="${c.id}">Оставить заявку</button>`, after() { view360(c); } };
};
function rentalQuote(c, from, to) {
  const valid = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
  if (!valid(from) || !valid(to) || from < day(0) || to <= from) return null;
  const days = Math.round((Date.parse(to)-Date.parse(from))/864e5);
  return {days, total: c.price * days};
}
VIEWS.book = async id => {
  const c = CONFIG.cars.find(c=>c.id==id);
  if (!c || !c.price) return unavailable('Заявка на аренду','Выбор автомобиля и тариф согласуйте с менеджером.');
  return {html:`${bk()}<h1 style="font-size:20px">${c.name}</h1><div class="card" style="margin-top:16px"><h3>Даты и время</h3><label for="d1" class="hint">Дата выдачи</label><input type="date" id="d1" min="${day(0)}" value="${day(1)}"><label for="d2" class="hint">Дата возврата</label><input type="date" id="d2" min="${day(2)}" value="${day(3)}"><label for="tm" class="hint">Время выдачи</label><select id="tm">${['09:00','12:00','15:00','18:00'].map(t=>`<option>${t}</option>`).join('')}</select><p class="hint" id="warn" role="alert"></p></div>
  <div class="card"><span class="mut">Предварительная стоимость</span><div class="num" id="t3"></div><p class="hint">Без дополнительных услуг. Залог ${fmt(CONFIG.deposit)} оплачивается отдельно. Срок, скидку и итоговую стоимость подтвердит менеджер.</p></div><p class="hint">Откроется чат Ярослава с текстом заявки. Нажмите «Отправить» в Telegram, чтобы передать её менеджеру.</p><button class="btn p" id="go" data-a="submit" data-id="${c.id}">Перейти к отправке в Telegram</button>`,after(){
    const calc=()=>{ const from=$('#d1').value,to=$('#d2').value,q=rentalQuote(c,from,to); $('#d2').min=from && from>=day(0) ? new Date(Date.parse(from)+864e5).toISOString().slice(0,10) : day(1); $('#warn').textContent=q?'':'Укажите даты: выдача не раньше сегодня, возврат позже выдачи.'; $('#go').disabled=!q; $('#t3').textContent=q?fmt(q.total):'—'; };
    $('#d1').onchange=$('#d2').onchange=calc;calc();
  }};
};
VIEWS.bookings = async () => unavailable('Мои заявки','История ещё не подключена к CRM. Статус отправленных в Telegram заявок можно уточнить у менеджера.');

VIEWS.packages = async () => { await API.getPackages(); return { html: `${bk()}<h1>Пакеты услуг</h1><p class="mut" style="margin:8px 0 16px">Готовые наборы для свадьбы, выходных и подарка. Доступность, стоимость и порядок оплаты подтвердит менеджер.</p>${pkgRows()}` }; };
VIEWS.pkg = async id => {
  const x = CONFIG.packages.find(x=>x.id===id);
  if (!x) return unavailable('Пакеты услуг','Уточните предложение у менеджера.');
  return {html:`${bk()}<h1>${x.t}</h1><div class="card" style="margin-top:16px"><p class="mut">${x.d}</p><p class="hint" style="margin-top:12px">Состав пакета, доступность и стоимость согласуются с менеджером.</p><button class="btn p" data-a="packageContact" data-id="${x.id}">Обсудить с менеджером</button></div>`};
};
VIEWS.profile = async () => {
  const [p,sp] = await Promise.all([API.getProfile(),getClubState()]);
  return {html:`<div class="hd">${logo()}</div><div class="row" style="gap:16px;margin-bottom:16px">${avatar(p)}<div><h1 style="font-size:20px">${p.name}</h1><span class="hint">${p.user?'@'+p.user:'Откройте приложение через Telegram'}</span></div></div>
  <div class="card"><div class="row sp"><span class="mut">Сумма аренд</span><b>${sp.linked?fmt(sp.rent):'0 ₽'}</b></div><p class="hint" style="margin-top:8px">${sp.linked?'Подтверждённые данные CRM.':'История из CRM ещё не загружена.'}</p><div class="row sp" style="margin-top:16px"><span class="mut">Уровень клуба</span><b>${sp.ready?sp.level:'Не определён'}</b></div><div class="row sp" style="margin-top:16px"><span class="mut">Скидка уровня</span><b>${sp.ready?sp.disc+'%':'Не определена'}</b></div></div>
  <button class="li" data-a="go" data-v="bookings">${I('file')}<span style="flex:1">История аренд и заявок</span>${I('chev')}</button>
  <button class="btn" data-a="tab" data-v="club">Карта участника в Club</button>
  <div class="card" style="margin-top:16px"><h3>Связь с менеджером</h3><p class="mut" style="margin-top:8px">Ярослав поможет с бронированием, условиями аренды и привязкой карты клиента.</p>${managerButton()}</div>`};
};


/* ===== 6. РОУТЕР И ДЕЙСТВИЯ ===== */
const NAV = [['home', 'Главная', 'home'], ['club', 'Club', 'layers'], ['cars', 'Аренда авто', 'car'], ['profile', 'Профиль', 'user']];
async function render() {
  const t = ++S.tok, cur = S.stack[S.stack.length - 1] || { n: S.tab };
  $('#app').innerHTML = '<div class="sk"></div><div class="sk"></div><div class="sk"></div>'; window.scrollTo(0, 0);
  let v; try { v = await VIEWS[cur.n](cur.a); } catch { v = unavailable('Не удалось открыть экран','Попробуйте ещё раз или напишите менеджеру.'); } if (t !== S.tok) return;
  $('#app').innerHTML = `<div class="scr" data-screen="${cur.n}">${v.html}</div>`; if (v.after) v.after(); bars(); bindOffers();
  $('#nav').innerHTML = NAV.map(n => `<button class="${n[0] === S.tab ? 'on' : ''}" data-a="tab" data-v="${n[0]}">${I(n[2], 22)}${n[1]}</button>`).join('');
  try { S.stack.length ? tg.BackButton.show() : tg.BackButton.hide(); } catch (e) {}
}
const toast = m => { const e = document.createElement('div'); e.className = 'toast'; e.textContent = m; document.body.appendChild(e); setTimeout(() => e.remove(), 2200); };
const modal = (h, st = '') => { const o = document.createElement('div'); o.className = 'ov'; o.innerHTML = `<div class="sheet" style="${st}">${h}</div>`; o.onclick = e => { if (e.target === o || e.target.closest('[data-close]')) o.remove(); }; document.body.appendChild(o); return o; };
function openManager(text = '') { const url='https://t.me/'+CONFIG.manager+(text?'?text='+encodeURIComponent(text):''); try { if(tg?.openTelegramLink) tg.openTelegramLink(url); else window.open(url,'_blank','noopener,noreferrer'); } catch { toast('Не удалось открыть Telegram. Напишите @'+CONFIG.manager); } }
const share = (text, url) => { const u = 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text); tg ? tg.openTelegramLink(u) : window.open(u, '_blank'); };
function bindOffers() {
  document.querySelectorAll('.offers').forEach(section => {
    const track = section.querySelector('.hs'), cards = [...track.children];
    let index = 0;
    const update = () => {
      const target = track.scrollLeft + parseFloat(getComputedStyle(track).paddingLeft);
      index = cards.reduce((best, card, i) => Math.abs(card.offsetLeft - target) < Math.abs(cards[best].offsetLeft - target) ? i : best, 0);
      section.dataset.index = index;
      const count = section.querySelector('[data-offer-count]');
      if (count) count.textContent = (index + 1) + ' / ' + cards.length;
      const prev = section.querySelector('[data-a=offerPrev]'), next = section.querySelector('[data-a=offerNext]');
      if (prev) prev.disabled = index === 0;
      if (next) next.disabled = index === cards.length - 1;
    };
    track.addEventListener('scroll', update, {passive:true});
    track.addEventListener('keydown', e => {
      if (e.target !== track || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      moveOffer(track, e.key === 'ArrowRight' ? 1 : -1);
    });
    update();
  });
}
function moveOffer(el, delta) {
  const section = el.closest('.offers'), track = section.querySelector('.hs');
  const index = Math.max(0, Math.min(track.children.length - 1, Number(section.dataset.index || 0) + delta));
  track.scrollTo({left: track.children[index].offsetLeft - parseFloat(getComputedStyle(track).paddingLeft),
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
}
const act = {
  offerPrev(d, el) { moveOffer(el, -1); },
  offerNext(d, el) { moveOffer(el, 1); },
  tab(d) { S.tab = d.v; S.stack = []; hap(); render(); },
  go(d) { S.stack.push({ n: d.v, a: d.id || d.k }); hap(); render(); },
  back() { S.stack.pop(); render(); },
  flt(d) { S.f.cls = d.v; render(); }, sel(d, el) { S.f[d.k] = el.value; render(); },
  offer(d) { const offer=CLUB_CONFIG.offers.find(x=>x.id===d.id); if(offer) openManager(`Здравствуйте! Хочу воспользоваться предложением «${offer.t}»: ${offer.d}. Подскажите условия и доступные даты.`); },
  async copy(d) { try { await navigator.clipboard.writeText(d.v); toast('Скопировано'); } catch { toast('Не удалось скопировать'); } },
  async invite() { const sp=await getClubState(); if(!sp.ready || !rawUser.id){toast('Приглашения будут доступны после запуска сервиса');return;} share('Приглашаю в Prime Drive Club', `https://t.me/${CONFIG.bot}?start=ref_${rawUser.id}`); },
  mgr(d) { const c=CONFIG.cars.find(c=>c.id==d.id); openManager(c?`Здравствуйте! Подскажите стоимость и доступные даты аренды ${c.name}.`:''); },

  packageContact(d) { const pkg=CONFIG.packages.find(x=>x.id===d.id); if(pkg) openManager(`Здравствуйте! Интересует пакет «${pkg.t}». Подскажите состав, условия и стоимость.`); },
  submit(d) {
    const c=CONFIG.cars.find(x=>x.id==d.id),from=$('#d1')?.value,to=$('#d2')?.value;
    const q=c&&rentalQuote(c,from,to);
    if(!q){toast('Проверьте даты аренды');return;}
    openManager(`Здравствуйте! Хочу оставить заявку на аренду.\nАвтомобиль: ${c.name}\nВыдача: ${dt(from)}, ${$('#tm').value}\nВозврат: ${dt(to)}\nДней: ${q.days}\nПредварительная стоимость: от ${fmt(q.total)}\nЗалог отдельно: ${fmt(CONFIG.deposit)}\nПодтвердите, пожалуйста, доступность и окончательную стоимость.`);
  },
  prizeContact(d){openManager(`Здравствуйте! Хочу уточнить использование клубного приза. Код: ${d.code}`);},
  async spin(){
    if(S.spin)return;
    S.spin=1;const button=$('#sb');if(button)button.disabled=true;
    let id=pendingSpin();if(!id){id=crypto.randomUUID();pendingSpin(id);}
    try {
      const data=await API.spinRoulette(id);pendingSpin('');
      if(!data.result)throw new Error('Не удалось получить результат');
      await animatePrize(data.result.prize.id);
      modal(`<h2>${data.result.prize.id==='none'?'В этот раз без приза':'Ваш приз'}</h2><p class="mut" style="margin-top:12px">${esc(data.result.prize.t)}</p>${data.result.code?`<p class="gold" style="margin-top:12px;overflow-wrap:anywhere">${esc(data.result.code)}</p><p class="hint">Действует до ${dt(data.result.exp)}. Скидки не складываются.</p>`:''}<button class="btn p" data-close>Закрыть</button>`);
    } catch(e) { toast(e.message||'Ошибка соединения. Повторите запрос.'); }
    finally {S.spin=0;if(button?.isConnected){button.disabled=false;button.textContent=pendingSpin()?'Получить результат попытки':'Крутить бесплатно';} if(S.stack.at(-1)?.n==='roulette')render();}
  },

  shr(d) { share('Мой выигрыш в Prime Drive Club: ' + d.v, `https://t.me/${CONFIG.bot}`); }, noop() {}
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && b.tagName !== 'SELECT' && b.tagName !== 'INPUT' && act[b.dataset.a]) act[b.dataset.a](b.dataset, b); });
document.addEventListener('change', e => { const b = e.target.closest('[data-a]'); if (b && (b.tagName === 'SELECT' || b.tagName === 'INPUT') && act[b.dataset.a]) act[b.dataset.a](b.dataset, b); });
try { tg.BackButton.onClick(() => act.back()); } catch (e) {}

function drawWheel() {
  const cv=$('#wc');if(!cv)return;const ctx=cv.getContext('2d'),d=window.devicePixelRatio||1;
  cv.width=cv.height=300*d;ctx.setTransform(d,0,0,d,150*d,150*d);let angle=-Math.PI/2;
  CONFIG.prizes.forEach((p,i)=>{const end=angle+2*Math.PI*p.w/100;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,138,angle,end);ctx.closePath();ctx.fillStyle=['#181818','#4a3912','#756020','#ae8b28','#F7E08A'][i];ctx.fill();ctx.strokeStyle='#D4AF37';ctx.lineWidth=1;ctx.stroke();
    if(p.w>=7){ctx.save();ctx.rotate((angle+end)/2);ctx.fillStyle='#fff';ctx.font='bold 14px Manrope,sans-serif';ctx.textAlign='right';ctx.fillText(p.s,126,5);ctx.restore();}angle=end;
  });
  ctx.beginPath();ctx.arc(0,0,142,0,Math.PI*2);ctx.strokeStyle='#D4AF37';ctx.lineWidth=6;ctx.stroke();cv.style.transform=`rotate(${S.rot}deg)`;
}
async function animatePrize(id){
  let before=0;const p=CONFIG.prizes.find(p=>{if(p.id===id)return true;before+=p.w;return false;});if(!p)return;
  const center=(before+p.w/2)*3.6,target=((360-center)%360+360)%360;
  S.rot+=360*4+((target-S.rot%360+360)%360);
  const cv=$('#wc');if(!cv)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  cv.style.transition=reduced?'none':'transform 3s cubic-bezier(.15,.7,.15,1)';cv.style.transform=`rotate(${S.rot}deg)`;
  if(!reduced)await sleep(3050);
}

/* ===== 7.1 ОБЗОР АВТО: перетаскивание листает кадры (loop: true — для полного круга из 24-36 кадров) ===== */
function view360(c) {
  const box = $('#v360'); if (!box) return; const F = c.frames, n = F.length, img = $('#v3i'); F.forEach(u => { new Image().src = u; });
  let pos = 0, x0 = null, last = 0;
  const thumbs = [...document.querySelectorAll('.thumbs button')];
  const selectPhoto = src => {
    img.src = src;
    thumbs.forEach(btn => btn.setAttribute('aria-pressed', btn.firstChild.getAttribute('src') === src));
    const active = thumbs.find(btn => btn.getAttribute('aria-pressed') === 'true');
    if (active) active.parentElement.scrollLeft = active.offsetLeft - (active.parentElement.clientWidth - active.offsetWidth) / 2;
  };
  thumbs.forEach((btn, i) => btn.onclick = () => {
    const src = c.photos[i];
    last = F.indexOf(src);
    pos = Math.max(last, 0);
    selectPhoto(src);
    tick();
  });
  const show = () => { const k = c.loop ? ((Math.round(pos) % n) + n) % n : Math.max(0, Math.min(n - 1, Math.round(pos))); if (!c.loop) pos = Math.max(0, Math.min(n - 1, pos)); if (k !== last) { last = k; selectPhoto(F[k]); tick(); } };
  box.onpointerdown = e => { x0 = e.clientX; box.setPointerCapture(e.pointerId); box.style.cursor = 'grabbing'; };
  box.onpointermove = e => { if (x0 === null) return; pos -= (e.clientX - x0) * n / box.clientWidth; x0 = e.clientX; show(); };
  box.onpointerup = box.onpointercancel = () => { x0 = null; box.style.cursor = 'grab'; };
}

/* ===== 8. КАРТА: наклон ===== */
function bindCard() {
  const c = $('#c3'); if (!c) return; let touching = false;
  const set = (rx, ry) => c.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;

  c.addEventListener('pointermove', e => { touching = true; const r = c.getBoundingClientRect(); set(-((e.clientY - r.top) / r.height - .5) * 24, ((e.clientX - r.left) / r.width - .5) * 24); });
  ['pointerleave', 'pointerup', 'pointercancel'].forEach(n => c.addEventListener(n, () => { touching = false; set(0, 0); }));
  window.ondeviceorientation = e => { if (touching || e.gamma == null || !$('#c3')) return; set(Math.max(-12, Math.min(12, (e.beta - 45) / 4)), Math.max(-12, Math.min(12, e.gamma / 3))); };
}
setInterval(() => { // общий секундный таймер: акции, попытки
  const n = Date.now(); document.querySelectorAll('[data-end]').forEach(e => e.textContent = dur(+e.dataset.end - n));
  document.querySelectorAll('[data-spin]').forEach(e => e.textContent = dur(DB.nextSpin - n));
}, 1000);

render();
