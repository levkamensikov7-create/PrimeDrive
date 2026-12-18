'use strict';
/* ===== 1. TELEGRAM ===== */
const tg = window.Telegram && window.Telegram.WebApp;
try { tg.ready(); tg.expand(); tg.setHeaderColor('#000000'); tg.setBackgroundColor('#000000'); tg.disableVerticalSwipes && tg.disableVerticalSwipes(); } catch (e) {}
const hap = (t = 'light') => { try { tg.HapticFeedback.impactOccurred(t); } catch (e) {} };
const tick = () => { try { tg.HapticFeedback.selectionChanged(); } catch (e) {} };
const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fmt = n => Math.round(n).toLocaleString('ru-RU').replace(/\u00a0/g, ' ') + ' ₽';
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const dt = x => new Date(x).toLocaleDateString('ru-RU');

/* ===== 2. CONFIG: сюда подставляются реальные данные ===== */
const CONFIG = {
  manager: 'cashhprime',            // ← username менеджера в Telegram
  bot: 'PrimeDrivespb_bot',         // ← username бота (для реферальных ссылок)
  deposit: 10000,
  spinEveryDays: 7,
  rouletteMinLevel: 1,              // ← с какого уровня доступна рулетка (индекс в levels: 0 BRONZE, 1 SILVER ...). В день рождения — на любом уровне
  levels: [                         // ← пороги уровней, скидки, привилегии
    { id: 'BRONZE', from: 0, disc: 3, perks: ['Скидка 3% на аренду', 'Клубные предложения', 'Бесплатная попытка рулетки в день рождения'] },
    { id: 'SILVER', from: 100000, disc: 5, perks: ['Скидка 5% на аренду', 'Рулетка призов: попытка раз в неделю', 'Приоритетное подтверждение заявок', 'Доставка авто со скидкой'] },
    { id: 'GOLD', from: 300000, disc: 7, perks: ['Скидка 7% на аренду', 'Бесплатный апгрейд класса раз в сезон', 'Личный менеджер'] },
    { id: 'PRIME', from: 700000, disc: 10, perks: ['Скидка 10% на аренду', 'Авто без залога по согласованию', 'Закрытые акции'] },
    { id: 'BLACK', from: 1500000, disc: 15, perks: ['Скидка 15% на аренду', 'Выдача авто вне очереди', 'Персональные условия'] }],
  prizes: [                         // ← реальные призы и вероятности (w, сумма = 100)
    { id: 'disc', t: 'Скидка 10% на аренду', s: '−10%', w: 22, win: 1 },
    { id: 'days', t: '1 бонусный день аренды', s: '+1 день', w: 12, win: 1 },
    { id: 'upg', t: 'Бесплатный апгрейд класса авто', s: 'Апгрейд', w: 8, win: 1 },
    { id: 'det', t: 'Детейлинг-мойка', s: 'Мойка', w: 12, win: 1 },
    { id: 'night', t: 'Ночь аренды в подарок', s: 'Ночь', w: 6, win: 1 },
    { id: 'prog', t: '10 000 ₽ к прогрессу клуба', s: '+10 000', w: 15, win: 1, rent: 10000 },
    { id: 'partner', t: 'Промокод партнёров', s: 'Партнёр', w: 10, win: 1 },
    { id: 'none', t: 'Попробуйте ещё раз', s: 'Пусто', w: 15, win: 0 }],
  classes: ['Premium', 'Sport', 'SUV', 'Business', 'Минивэн'],
  cars: [                           // ← автопарк. photos — галерея, frames — кадры для обзора (чем больше кадров по кругу, тем плавнее)
    { id: 1, name: 'BMW i5 G60', cls: 'Business', hp: 340, acc: 6.1, seats: 5, drive: 'Задний', price: 12000, dep: 10000, // ← уточнить комплектацию и залог; цена от клиента
      desc: ['BMW i5 G60 — тот случай, когда статус не нужно доказывать громким выхлопом.',
        'Острые линии, дерзкий взгляд, мгновенная электрическая динамика и стиль, который невозможно спутать.',
        'Он не пытается понравиться всем. Он просто притягивает взгляды.',
        'BMW i5. Будущее выглядит именно так.',
        '🪙 PrimeDrive | Аренда автомобилей премиум-класса.',
        'Доступен всего от 12 000 ₽ в сутки ⭐ Для бронирования свяжитесь с менеджером'],
      photos: [3, 4, 5, 1, 8, 2, 7, 6].map(n => `img/i5g60-${n}.jpg`), frames: [3, 5, 1, 8].map(n => `img/i5g60-${n}.jpg`), loop: false, busy: [] },
    { id: 2, name: 'Cadillac Lyriq', cls: 'SUV', hp: 500, acc: 4.6, seats: 5, drive: 'Полный', price: 15000, dep: 10000, // ← мощность, привод и залог уточнить; цена и разгон от клиента
      tease: '🔥 Хочешь почувствовать, что такое настоящая роскошь на колёсах? 🔥',
      desc: ['Забудь про обычные авто — у нас в прокате Cadillac Lyriq: стиль, мощь и тишина электромотора, от которой мурашки по коже. Это не просто поездка — это заявление.',
        'Врывайся в город с характером — бронируй Lyriq и забери максимум драйва! 😎🚙',
        '😎 У Lyriq — фирменная световая панель Cadillac Crest Illuminated Grille: в темноте она смотрится как футуристичный арт‑объект!',
        '🥵 Разгон до 100 км/ч примерно за 4,6 секунды — и всё это почти беззвучно: эффект «вау» гарантирован, когда ты плавно, но стремительно уходишь со светофора.',
        '🫆 Готов покорять улицы Петербурга в стиле премиум‑электро? Пиши — подберём тариф! 🤩🏙'],
      photos: [1, 2, 3, 6, 4, 5].map(n => `img/lyriq-${n}.jpg`), frames: [1, 3, 2, 6].map(n => `img/lyriq-${n}.jpg`), loop: false, busy: [] },
    { id: 3, name: 'BMW 5 G30', cls: 'Business', hp: 340, acc: 5.1, seats: 5, drive: 'Задний', price: 9500, dep: 10000, // ← мощность, разгон, привод и залог уточнить (мои заглушки); цена от клиента
      desc: ['BMW 5 серии G30 в глубоком чёрном цвете. Классика бизнес-класса, где динамика, комфорт и статус собраны в одном кузове.',
        '🚗 Рядная «шестёрка» и точное шасси: уверенный разгон, чёткий руль. Мягкая подвеска, тишина в салоне, кожа и климат-контроль для долгих маршрутов.',
        'Строгий чёрный кузов уместен везде: на встрече, на съёмке, у ресторана. Вместительный багажник и просторный второй ряд.',
        '🤩 Доступна сейчас, по городу и на межгород. В комплекте полный бак, ОСАГО и круглосуточная поддержка. Выдача за 10 минут.',
        'Стаж от 1 года, возраст от 20 лет, залог 10 000 ₽. Актуальную стоимость уточняйте у менеджера.'],
      photos: [2, 3, 1, 4, 6, 5].map(n => `img/bmw5-${n}.jpg`), frames: [2, 3, 1].map(n => `img/bmw5-${n}.jpg`), loop: false, busy: [] },
    { id: 4, inquiryOnly: true, price: 12000, name: 'BMW i5 G60 удлинённый', cls: 'Business', photos: ['img/bmw-g60.jpg'] },
    { id: 5, inquiryOnly: true, price: 14000, name: 'BMW iX', cls: 'SUV', photos: ['img/bmw-ix.jpg'] },
    { id: 6, inquiryOnly: true, price: 9500, name: 'BMW 5 Series F10', cls: 'Business', photos: ['img/bmw-f10.jpg'] },
    { id: 7, inquiryOnly: true, price: 14000, name: 'Mercedes-Benz EQS AMG', cls: 'Premium', photos: ['img/mercedes-eq.jpg'] },
    { id: 8, name: 'Mercedes-Benz Vito Maybach', cls: 'Минивэн', photos: ['img/mercedes-v.jpg'] },
    { id: 9, inquiryOnly: true, price: 20000, name: 'Audi RS e-tron GT', cls: 'Sport', photos: ['img/audi-etron-gt.jpg'] },
    { id: 10, name: 'Maserati Levante', cls: 'SUV', photos: ['img/maserati-levante.jpg'] }],
  packages: [                       // ← пакеты услуг: состав и цены заменить на реальные
    { id: 'wedding', icon: 'heart', t: 'Свадьба', d: 'Машины с водителем и украшением для вашего торжества', disc: 1, date: 'Дата свадьбы',
      inc: ['Автомобиль с водителем на 6 часов', 'Украшение автомобиля', 'Подача к месту сбора и на фотосессию', 'Маршрут согласуется с менеджером'],
      tiers: [{ t: 'Один автомобиль', p: 90000 }, { t: 'Кортеж из двух автомобилей', p: 170000 }] },
    { id: 'weekend', icon: 'sun', t: 'Выходные', d: 'Автомобиль с вечера пятницы до утра понедельника', disc: 1, date: 'Дата выдачи (пятница)',
      inc: ['Выдача в пятницу с 18:00', 'Возврат в понедельник до 10:00', 'Пробег до 600 км', 'Страховка по условиям аренды'],
      tiers: [{ t: 'Business', p: 85000 }, { t: 'Sport', p: 110000 }, { t: 'SUV', p: 120000 }] },
    { id: 'gift', icon: 'gift', t: 'Подарок', d: 'Сертификат на аренду автомобиля, который можно подарить', disc: 0, name: 'Имя получателя',
      inc: ['Именной сертификат в Telegram', 'Срок действия 6 месяцев', 'Получатель сам выбирает авто и даты', 'Можно передать лично в подарочной упаковке'],
      tiers: [{ t: 'Сертификат 30 000 ₽', p: 30000 }, { t: 'Сертификат 50 000 ₽', p: 50000 }, { t: 'Сертификат 100 000 ₽', p: 100000 }] }],
  options: [{ id: 'driver', t: 'Водитель', p: 6000 }, { id: 'seat', t: 'Детское кресло', p: 500 }, { id: 'deliv', t: 'Доставка авто', p: 3000 }],
  statuses: { new: 'Новая', ok: 'Подтверждена', act: 'Активна', done: 'Завершена', no: 'Отменена' },
  texts: {                          // ← тексты правил
    terms: ['Условия программы', 'Уровень зависит от общей суммы завершённых аренд. Скидка считается от стоимости аренды. Привилегии и доступность автомобиля менеджер подтверждает отдельно.'],
    rules: ['Правила Prime Drive Club', 'Здесь появятся правила клуба.'],
    privacy: ['Политика конфиденциальности', 'Здесь появится политика конфиденциальности.'],
    pd: ['Обработка персональных данных', 'Здесь появится согласие на обработку персональных данных.'],
    rent: ['Условия аренды', 'Заявку подтверждает менеджер, платить нужно на месте. Залог — 10 000 ₽. Требования к водителю менеджер уточнит при подтверждении.'],
    faq: ['Вопросы и ответы', 'Как оставить заявку: выберите автомобиль, даты и опции, затем отправьте её. Когда платить: на месте, после подтверждения менеджером. Как работает рулетка: она открывается с определённого уровня клуба, попытка раз в неделю, ещё по одной после аренды и за друга. В день рождения крутить можно на любом уровне.']
  }
};

/* ===== 3. MOCK-СЛОЙ (заменить на запросы к боту / БД) ===== */
const U = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) || { id: 123, first_name: 'Лев', last_name: '', username: 'Graffov73' };
const DB = {
  rent: 64000, since: Date.now() - 90 * 864e5, attempts: 1, nextSpin: 0, birthday: '',
  prizes: [], sound: false, bookings: [], active: {},
  notif: { offers: true, routes: true, status: true, prizes: true },
  offers: [{ id: 1, t: 'Уикенд на спорткаре', d: 'Скидка 15% на аренду с пятницы по воскресенье', end: Date.now() + 2.5 * 864e5 },
           { id: 2, t: 'Деловая неделя', d: 'Седьмые сутки аренды Business в подарок', end: Date.now() + 6 * 864e5 }],
  hist: [{ t: 'Аренда BMW i5 G60', v: '+38 000 ₽ к прогрессу', d: Date.now() - 20 * 864e5 }, { t: 'Приз рулетки: прогресс клуба', v: '+10 000 ₽ к прогрессу', d: Date.now() - 40 * 864e5 }, { t: 'Приветственный бонус', v: '+1 попытка рулетки', d: Date.now() - 90 * 864e5 }]
};
const lvIdx = r => CONFIG.levels.reduce((a, l, k) => r >= l.from ? k : a, 0);
const API = {
  async getProfile() {
    await sleep(200); const i = lvIdx(DB.rent), lv = CONFIG.levels[i], nx = CONFIG.levels[i + 1];
    return { name: [U.first_name, U.last_name].filter(Boolean).join(' '), first: U.first_name, user: U.username || '', photo: U.photo_url || '',
      num: 'PD-' + String(U.id % 1e6).padStart(6, '0'), rent: DB.rent, i, lv, nx, left: nx ? nx.from - DB.rent : 0,
      pct: nx ? (DB.rent - lv.from) / (nx.from - lv.from) : 1, since: DB.since, ref: 'PD' + (U.id * 7919 % 1e6).toString(36).toUpperCase() };
  },
  async getSpinState() { // доступ к рулетке: уровень не ниже rouletteMinLevel, плюс подарочная попытка в день рождения
    const t = new Date(), ok = lvIdx(DB.rent) >= CONFIG.rouletteMinLevel, md = String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
    const bd = !!DB.birthday && DB.birthday.slice(5) === md && DB.bdYear !== t.getFullYear();
    if (ok && DB.attempts < 1 && DB.nextSpin && Date.now() >= DB.nextSpin) { DB.attempts++; DB.nextSpin = 0; }
    return { n: (ok ? DB.attempts : 0) + (bd ? 1 : 0), next: DB.nextSpin, sound: DB.sound, ok, bd, min: CONFIG.levels[CONFIG.rouletteMinLevel].id };
  },
  async spinRoulette() { // «серверное» решение: результат определён ДО анимации
    const st = await API.getSpinState(); if (st.n < 1) throw new Error('Нет доступных попыток');
    if (st.bd) DB.bdYear = new Date().getFullYear(); // подарочная попытка тратится первой
    else { DB.attempts--; if (DB.attempts < 1) DB.nextSpin = Date.now() + CONFIG.spinEveryDays * 864e5; }
    let r = Math.random() * 100, idx = 0; for (; idx < CONFIG.prizes.length - 1; idx++) { r -= CONFIG.prizes[idx].w; if (r < 0) break; }
    const prize = CONFIG.prizes[idx]; let code = '';
    if (prize.win) { code = 'PD-' + Math.random().toString(36).slice(2, 8).toUpperCase(); DB.prizes.unshift({ t: prize.t, code, st: 'act', exp: Date.now() + 30 * 864e5 }); if (prize.rent) DB.rent += prize.rent; }
    await sleep(150); return { index: idx, prize, code };
  },
  async getMyPrizes() { return DB.prizes; },
  async getCars(f = {}) {
    await sleep(150); let c = CONFIG.cars.filter(x => (!f.cls || x.cls === f.cls) && (!f.seats || x.seats >= f.seats));
    if (f.sort) c.sort((a, b) => {
      if (a.price == null || b.price == null) return Number(a.price == null) - Number(b.price == null);
      return f.sort === 'asc' ? a.price - b.price : b.price - a.price;
    });
    return c;
  },
  async createBooking(b) { await sleep(400); DB.bookings.unshift({ ...b, id: Date.now(), st: 'new', at: Date.now() }); return true; },
  async getBookings() { return DB.bookings; },
  async getOffers() { return DB.offers; },
  async getPackages() { return CONFIG.packages; },
  async createPackageRequest(b) { await sleep(400); DB.bookings.unshift({ ...b, id: Date.now(), st: 'new', at: Date.now() }); return true; },
  async activateOffer(id) { DB.active[id] = 1; return true; },
  async getHistory() { return DB.hist; },
  async getRating() { return { top: [['А***и К.', 2140000], ['М***а С.', 1620000], ['Д***й П.', 1180000], ['Е***а В.', 910000], ['И***р Н.', 745000]], me: 12 }; },
  async saveSettings(p) { Object.assign(DB.notif, p.notif || {}); if (p.birthday !== undefined && !DB.birthday) DB.birthday = p.birthday; if (p.sound !== undefined) DB.sound = p.sound; return true; }
};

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
const bk = () => tg ? '' : `<button class="btn" data-a="back" style="width:auto;padding:0 16px;margin:0 0 16px">Назад</button>`;
const mini = (p, big) => `<div class="row sp"><div><div class="mut">Ваш уровень</div><div class="f" style="font-size:${big ? 24 : 18}px">${p.lv.id}</div></div><div style="text-align:right"><div class="num">${p.lv.disc}%</div><div class="hint">скидка</div></div></div><div class="bar"><i data-w="${p.pct * 100}"></i></div><div class="hint">${p.nx ? `До уровня ${p.nx.id} ещё ${fmt(p.left)}` : 'Высший уровень'}</div>`;

/* ===== 5. ЭКРАНЫ ===== */
const S = { tab: 'home', stack: [], rot: 0, spin: 0, tok: 0, f: {} };
const VIEWS = {};
VIEWS.home = async () => {
  const [p, o, sp] = await Promise.all([API.getProfile(), API.getOffers(), API.getSpinState()]);
  return { html: `<div class="hd">${logo()}${avatar(p)}</div><p class="mut">Рады вас видеть,</p><h1>${p.first}</h1>
  <button class="card glow tier" data-a="tab" data-v="club" style="width:100%;text-align:left;margin-top:16px;color:#fff;cursor:pointer">${mini(p)}</button>
  <h2>Ваш следующий выезд</h2><div class="card trip"><img src="${CONFIG.cars[0].photos[0]}" alt=""><h3 style="margin:8px 0">Автомобиль на любой случай</h3><p class="mut">Выберите машину и даты. Заявку подтвердит менеджер, оплата на месте.</p>
  <button class="btn p" data-a="tab" data-v="cars">Подобрать автомобиль ${I('arrow', 18)}</button><button class="btn" data-a="go" data-v="bookings">Мои заявки</button></div>
  <div class="g2"><button class="tile" data-a="tab" data-v="cars"><span class="gold-i">${I('car')}</span>Аренда</button><button class="tile" data-a="go" data-v="routes"><span class="gold-i">${I('map')}</span>Маршруты</button>
  <button class="tile" data-a="go" data-v="info" data-k="rent"><span class="gold-i">${I('file')}</span>Условия</button><button class="tile" data-a="go" data-v="info" data-k="faq"><span class="gold-i">${I('help')}</span>Вопросы и ответы</button></div>
  <div class="card glow row" style="gap:16px"><div class="wheelmini"><span>PD</span></div><div style="flex:1"><h3>Рулетка призов</h3><p class="hint">${spinNote(sp)}</p>
  <button class="btn ${sp.n > 0 ? 'p' : ''}" data-a="${!sp.ok && !sp.bd ? 'tab' : 'go'}" data-v="${!sp.ok && !sp.bd ? 'club' : 'roulette'}">${sp.n > 0 ? 'Крутить' : !sp.ok ? 'Об уровнях' : 'Открыть'}</button></div></div>
  <h2>Пакеты услуг</h2>${pkgRows()}
  <h2>Акции для участников</h2>${offersHtml(o)}`, after: bars };
};
const pkgRows = () => CONFIG.packages.map(x => `<button class="li" data-a="go" data-v="pkg" data-id="${x.id}"><span class="gold-i">${I(x.icon, 28)}</span><span style="flex:1"><b>${x.t}</b><br><span class="hint">${x.d}</span></span>${I('chev')}</button>`).join('');
const spinNote = sp => sp.bd ? 'В день рождения одна попытка за наш счёт' : !sp.ok ? `Откроется на уровне ${sp.min}` : sp.n > 0 ? 'Попыток в запасе: ' + sp.n : 'Новая попытка через <b data-spin>' + dur(sp.next - Date.now()) + '</b>';
const offersHtml = o => o.length ? `<section class="offers" aria-label="Акции для участников"><div class="hs" tabindex="0" aria-label="Карточки акций">${o.map(x => `<div class="card glow"><span class="gold-i">${I('tag')}</span><h3 style="margin:8px 0">${x.t}</h3><p class="mut">${x.d}</p><p class="hint">До конца акции <b data-end="${x.end}">${dur(x.end - Date.now())}</b></p>
  <button class="btn ${DB.active[x.id] ? '' : 'p'}" ${DB.active[x.id] ? 'disabled' : ''} data-a="offer" data-id="${x.id}">${DB.active[x.id] ? 'Активировано' : 'Активировать'}</button></div>`).join('')}</div>${o.length > 1 ? '<div class="offer-nav"><button type="button" class="btn" data-a="offerPrev" aria-label="Предыдущая акция">←</button><span class="hint" data-offer-count aria-live="polite">1 / ' + o.length + '</span><button type="button" class="btn" data-a="offerNext" aria-label="Следующая акция">→</button></div>' : ''}</section>`
  : empty('tag', 'Акций пока нет', 'Когда появится что-то для вас, покажем здесь и напишем в Telegram.');
const bars = () => requestAnimationFrame(() => document.querySelectorAll('.bar i').forEach(e => e.style.width = e.dataset.w + '%'));

VIEWS.club = async () => {
  const [p, h, o] = await Promise.all([API.getProfile(), API.getHistory(), API.getOffers()]);
  const C = 2 * Math.PI * 44, nx = p.nx;
  return { html: `<div class="hd">${logo()}${avatar(p)}</div><h1>Club</h1><p class="mut" style="margin-bottom:16px">Карта участника и ваш прогресс</p>
  <div class="float"><div class="c3" id="c3"><div class="inner">${cardFace(p, 0)}</div></div></div>
  <div class="lvs">${CONFIG.levels.map((l, k) => `<div class="lv ${k > p.i ? 'lk' : ''} ${k === p.i ? 'cur' : ''}"><div class="f" style="font-size:13px">${l.id}</div><div class="num" style="font-size:18px">${l.disc}%</div>${k > p.i ? `<span style="position:absolute;right:8px;top:8px;color:var(--s)">${I('lock', 16)}</span>` : ''}</div>`).join('')}</div>
  <div class="card row" style="gap:16px"><svg width="104" height="104" viewBox="0 0 104 104"><defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7E08A"/><stop offset=".5" stop-color="#D4AF37"/><stop offset="1" stop-color="#8E6B14"/></linearGradient></defs><circle cx="52" cy="52" r="44" fill="none" stroke="#1c1c1c" stroke-width="8"/><circle id="ring" cx="52" cy="52" r="44" fill="none" stroke="url(#gg)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}" transform="rotate(-90 52 52)" style="transition:stroke-dashoffset 1.2s ease" data-off="${C * (1 - p.pct)}"/><text x="52" y="58" text-anchor="middle" fill="#fff" font-family="Russo One" font-size="20">${Math.round(p.pct * 100)}%</text></svg>
  <div><div class="mut">Сумма аренд</div><div class="num" style="font-size:22px">${fmt(p.rent)}</div><p class="hint">${nx ? `До уровня ${nx.id} ещё ${fmt(p.left)}, и скидка вырастет с ${p.lv.disc}% до ${nx.disc}%.` : 'Это высший уровень клуба.'}</p></div></div>
  <h2>Что вам доступно</h2><div class="card">${p.lv.perks.map(x => `<div class="row" style="padding:4px 0"><span class="gold-i">${I('check', 18)}</span>${x}</div>`).join('')}${nx ? `<p class="hint" style="margin-top:8px">Откроется на уровне ${nx.id}:</p>${nx.perks.filter(x => !p.lv.perks.includes(x)).map(x => `<div class="row mut" style="padding:4px 0"><span>${I('lock', 16)}</span>${x}</div>`).join('')}` : ''}</div>
  <h2>История прогресса</h2><div class="card">${h.map(x => `<div class="row sp" style="padding:8px 0"><div><div>${x.t}</div><div class="hint">${dt(x.d)}</div></div><b class="gold" style="text-align:right;font-size:12px">${x.v}</b></div>`).join('')}</div>
  <div class="g2"><button class="btn" data-a="go" data-v="rating">Рейтинг клуба</button><button class="btn" data-a="go" data-v="info" data-k="terms">Условия программы</button></div>
  <button class="btn" data-a="invite">Пригласить друга</button><h2>Акции для участников</h2>${offersHtml(o)}`,
  after() { bindCard(); requestAnimationFrame(() => { const r = $('#ring'); r.style.strokeDashoffset = r.dataset.off; }); } };
};
const cardFace = (p, back) => `<div class="face"><div class="row sp"><div class="logo" style="font-size:14px"><b>PRIME</b> <i>DRIVE</i></div><div class="mono" style="width:32px;height:32px;font-size:16px">PD</div></div>
  <div class="f" style="font-size:28px;margin-top:24px;background:var(--gm);-webkit-background-clip:text;background-clip:text;color:transparent">${p.lv.id}</div><div style="margin-top:8px;font-weight:600">${p.name.toUpperCase()}</div><div class="hint" style="letter-spacing:.12em">${p.num}</div>
  <div style="position:absolute;right:16px;bottom:16px;text-align:right"><div class="num">${p.lv.disc}%</div><div class="hint">скидка</div></div><div class="wm">PD</div></div>`;

VIEWS.roulette = async () => {
  const sp = await API.getSpinState();
  return { html: `${bk()}<h1>Рулетка призов</h1><p class="mut" style="margin-bottom:16px">Попыток: <b class="gold" id="att">${sp.n}</b>${sp.bd ? ' · одна из них в подарок на день рождения' : !sp.ok ? ` · откроется на уровне ${sp.min}` : sp.n < 1 ? ` · новая через <b data-spin>${dur(sp.next - Date.now())}</b>` : ''}</p>
  <div class="wh" ${sp.n < 1 ? 'style="opacity:.5"' : ''}><div class="ptr" id="ptr"></div><canvas id="wc"></canvas><div class="hub">PD</div></div>
  ${!sp.ok && !sp.bd ? '<button class="btn p" data-a="tab" data-v="club">Посмотреть уровни</button>' : `<button class="btn p" id="sb" data-a="spin" ${sp.n < 1 ? 'disabled' : ''}>Крутить</button>`}
  <div class="g2"><button class="btn" data-a="go" data-v="prizes">Мои призы</button><button class="btn" data-a="go" data-v="odds">Условия розыгрыша</button></div>
  <label class="sw"><span class="row">${I('sound', 18)} Звук</span><input type="checkbox" id="snd" ${sp.sound ? 'checked' : ''}></label>
  <h2>Откуда берутся попытки</h2><div class="card mut">Рулетка открывается с уровня ${sp.min}. Дальше раз в неделю вы получаете попытку бесплатно, ещё одну после каждой завершённой аренды и ещё одну за приглашённого друга. В свой день рождения крутить можно на любом уровне.</div>`,
  after() { drawWheel(); document.fonts && document.fonts.ready.then(drawWheel); $('#wc').style.transform = `rotate(${S.rot}deg)`; $('#snd').onchange = e => API.saveSettings({ sound: e.target.checked }).then(() => DB.sound = e.target.checked); } };
};
VIEWS.prizes = async () => { const l = await API.getMyPrizes(); return { html: `${bk()}<h1>Мои призы</h1><div style="height:16px"></div>${l.length ? l.map(x => `<div class="card"><h3>${x.t}</h3><div class="row sp" style="margin-top:8px"><code class="gold">${x.code}</code><button class="btn" data-a="copy" data-v="${x.code}" style="width:auto;margin:0;min-height:32px;padding:0 16px">${I('copy', 16)} Копировать</button></div><p class="hint" style="margin-top:8px">Действует до ${dt(x.exp)} · <span class="badge">${x.st === 'act' ? 'Активен' : x.st === 'used' ? 'Использован' : 'Истёк'}</span></p></div>`).join('') : empty('gift', 'Призов пока нет', 'Всё, что выиграете в рулетке, окажется здесь вместе с промокодами.')}` }; };
VIEWS.odds = async () => ({ html: `${bk()}<h1>Условия розыгрыша</h1><div class="card" style="margin-top:16px">${CONFIG.prizes.map(x => `<div class="row sp" style="padding:8px 0;border-bottom:1px solid #1c1c1c"><span>${x.t}</span><b class="gold">${x.w}%</b></div>`).join('')}</div><p class="hint">Приз выбирается в момент нажатия, анимация только показывает его. Срок действия приза 30 дней.</p>` });
VIEWS.rating = async () => { const r = await API.getRating(); return { html: `${bk()}<h1>Рейтинг клуба</h1><div class="card" style="margin-top:16px">${r.top.map((x, k) => `<div class="row sp" style="padding:8px 0"><span class="row"><b class="gold f" style="width:24px">${k + 1}</b>${x[0]}</span><span class="mut">${fmt(x[1])}</span></div>`).join('')}<div class="row sp" style="padding:12px 8px;margin-top:8px;border:1px solid var(--g);border-radius:12px"><b>Ваша позиция</b><b class="gold">${r.me}</b></div></div>` }; };
VIEWS.info = async k => { const t = CONFIG.texts[k]; return { html: `${bk()}<h1>${t[0]}</h1><div class="card" style="margin-top:16px"><p class="mut">${t[1]}</p></div>` }; };
VIEWS.routes = async () => ({ html: `${bk()}<h1>Маршруты</h1><div style="height:16px"></div>${empty('map', 'Маршруты в разработке', 'Готовим подборки красивых дорог. Сообщим в Telegram, когда они будут готовы.')}` });

const requestCard = c => `<button class="card request" data-a="go" data-v="car" data-id="${c.id}">
  <img src="${c.photos[0]}" alt="" loading="lazy">
  <div class="row sp"><h3>${c.name}</h3><span class="badge">${c.cls}</span></div>
  <div class="row sp gold"><b>${c.price == null ? 'Цена по запросу' : fmt(c.price) + ' / сутки'}</b>${I('arrow', 18)}</div><p class="hint" style="margin-top:8px">Залог ${fmt(CONFIG.deposit)}</p></button>`;
VIEWS.cars = async () => {
  const f = S.f, l = await API.getCars(f);
  return { html: `<div class="hd">${logo()}</div><h1>Аренда авто</h1><button class="li" data-a="go" data-v="packages"><span class="gold-i">${I('gift', 22)}</span><span style="flex:1">Пакеты услуг: свадьба, выходные, подарок</span>${I('chev')}</button>${CONFIG.cars.length > 1 ? `<div class="chips" style="margin-top:16px">${['', ...CONFIG.classes.filter(k => CONFIG.cars.some(c => c.cls === k))].map(c => `<button class="chip ${(f.cls || '') === c ? 'on' : ''}" data-a="flt" data-k="cls" data-v="${c}">${c || 'Все'}</button>`).join('')}</div>
  <div class="g2" style="margin-bottom:16px"><select data-a="sel" data-k="sort"><option value="">Сортировка</option><option value="asc" ${f.sort === 'asc' ? 'selected' : ''}>Цена по возрастанию</option><option value="desc" ${f.sort === 'desc' ? 'selected' : ''}>Цена по убыванию</option></select>
  <select data-a="sel" data-k="seats"><option value="">Любые места</option>${[2, 4, 5].map(n => `<option value="${n}" ${f.seats == n ? 'selected' : ''}>От ${n} мест</option>`).join('')}</select></div>
  ` : '<div style="height:16px"></div>'}
  ${l.length ? l.map(c => (c.price == null || c.inquiryOnly) ? requestCard(c) : `<button class="card" data-a="go" data-v="car" data-id="${c.id}" style="width:100%;text-align:left;color:#fff;cursor:pointer">${carArt(1, c.photos.length || 10, c)}<div class="row sp" style="margin-top:8px"><h3>${c.name}</h3>${busyNow(c) ? '<span class="badge no">Занят</span>' : '<span class="badge">Доступен</span>'}</div><p class="hint">${c.cls} · ${c.hp} л.с. · 0–100 за ${c.acc} с · ${c.seats} мест</p>${c.tease ? `<p class="mut" style="margin:8px 0">${c.tease}</p>` : ''}<div class="row sp"><b class="gold">${fmt(c.price)} / сутки</b><span class="hint">Залог ${fmt(CONFIG.deposit)}</span></div></button>`).join('') : empty('car', 'Под фильтры ничего не подошло', 'Ослабьте условия, и автомобили вернутся в список.')}` };
};
const busyNow = c => c.busy.some(b => b[0] <= day(0) && day(0) <= b[1]);
VIEWS.car = async id => {
  const c = CONFIG.cars.find(x => x.id == id);
  if (c.price == null || c.inquiryOnly) return { html: `${bk()}<img class="car" src="${c.photos[0]}" alt="${c.name}">
    <h1 style="margin-top:16px;font-size:20px">${c.name}</h1><p class="mut">${c.cls}</p>
    <div class="card" style="margin-top:16px"><h3 class="gold">${c.price == null ? 'Цена по запросу' : fmt(c.price) + ' / сутки'}</h3><p class="hint" style="margin-top:12px">Залог ${fmt(CONFIG.deposit)}</p>
    <button class="btn p" data-a="mgr" data-id="${c.id}">${I('send')} Написать менеджеру</button></div>` };
  return { html: `${bk()}${c.frames && c.frames.length ? `<div class="card" id="v360" style="padding:0;overflow:hidden;touch-action:pan-y;user-select:none;cursor:grab"><div class="car"><img id="v3i" src="${c.frames[0]}" alt="" draggable="false" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover"><span class="cnt">Обзор</span></div><p class="hint" style="padding:8px 16px">Двигайте фото пальцем, чтобы осмотреть машину</p></div>` : ''}
  ${c.frames?.length && c.photos.length ? `<div class="thumbs">${c.photos.map((src,i)=>`<button type="button" aria-pressed="${src===c.frames[0]}"><img src="${src}" alt="${c.name} ${i+1}/${c.photos.length}"></button>`).join('')}</div>` : `<div class="gal">${(c.photos.length ? c.photos : [1, 2, 3]).map((_, i, a) => carArt(i + 1, a.length, c)).join('')}</div>`}<h1 style="margin-top:16px;font-size:20px">${c.name}</h1><p class="mut">${c.cls}</p>
  <div class="spec"><div><span class="hint">Мощность</span><b>${c.hp} л.с.</b></div><div><span class="hint">Разгон 0–100</span><b>${c.acc} с</b></div><div><span class="hint">Мест</span><b>${c.seats}</b></div><div><span class="hint">Привод</span><b>${c.drive}</b></div><div><span class="hint">Цена за сутки</span><b class="gold">${fmt(c.price)}</b></div><div><span class="hint">Залог</span><b>${fmt(CONFIG.deposit)}</b></div></div>
  ${c.desc ? `<h2>Об автомобиле</h2><div class="card g8">${c.desc.map(t => `<p>${t}</p>`).join('')}</div>` : ''}
  <h2>Когда занята</h2><div class="card">${c.busy.length ? c.busy.map(b => `<div class="row">${I('cal', 18)} ${dt(b[0])} — ${dt(b[1])}</div>`).join('') : '<span class="mut">На ближайшие дни машина свободна</span>'}</div>
  <p class="hint">${CONFIG.texts.rent[1]}</p><button class="btn p" data-a="go" data-v="book" data-id="${c.id}">Оставить заявку</button>`, after() { view360(c); } };
};
VIEWS.book = async id => {
  const c = CONFIG.cars.find(x => x.id == id), p = await API.getProfile();
  return { html: `${bk()}<h1 style="font-size:20px">${c.name}</h1><div class="card" style="margin-top:16px"><h3 style="margin-bottom:8px">Даты и время</h3><div class="g2"><input type="date" id="d1" min="${day(0)}" value="${day(1)}"><input type="date" id="d2" min="${day(0)}" value="${day(3)}"></div>
  <select id="tm" style="margin-top:8px">${['09:00', '12:00', '15:00', '18:00'].map(t => `<option>${t}</option>`).join('')}</select><p class="hint" id="warn" style="color:var(--red)"></p></div>
  <div class="card"><h3>Дополнительно</h3>${CONFIG.options.map(o => `<label class="sw"><span>${o.t} · ${fmt(o.p)}</span><input type="checkbox" class="op" value="${o.id}"></label>`).join('')}</div>
  <div class="card glow"><div class="row sp"><span class="mut">Аренда</span><b id="t1"></b></div><div class="row sp"><span class="mut">Скидка ${p.lv.id} ${p.lv.disc}%</span><b id="t2"></b></div><div class="row sp" style="margin-top:8px"><span>Итого</span><span class="num" id="t3"></span></div></div>
  <p class="hint">Заявку подтвердит менеджер, оплата на месте.</p><button class="btn p" id="go" data-a="submit" data-id="${c.id}">Отправить заявку</button>`,
  after() { const calc = () => { const a = new Date($('#d1').value), b = new Date($('#d2').value), n = Math.max(1, Math.round((b - a) / 864e5)); let base = c.price * n; document.querySelectorAll('.op:checked').forEach(o => base += CONFIG.options.find(x => x.id === o.value).p);
    const ds = base * p.lv.disc / 100, bad = c.busy.some(r => $('#d1').value <= r[1] && $('#d2').value >= r[0]) || b < a; $('#warn').textContent = bad ? 'На эти даты машина занята, или дата возврата раньше выдачи' : ''; $('#go').disabled = bad;
    $('#t1').textContent = fmt(base); $('#t2').textContent = '−' + fmt(ds); $('#t3').textContent = fmt(base - ds); S.total = base - ds; };
    document.querySelectorAll('#d1,#d2,.op').forEach(e => e.onchange = calc); calc(); } };
};
VIEWS.bookings = async () => { const l = await API.getBookings(); return { html: `${bk()}<h1>Мои заявки</h1><div style="height:16px"></div>${l.length ? l.map(b => { const pk = b.pkg && CONFIG.packages.find(x => x.id === b.pkg), c = pk ? { name: pk.t + ' · ' + b.tier } : CONFIG.cars.find(x => x.id == b.carId); return `<div class="card"><div class="row sp"><h3>${c.name}</h3><span class="badge">${CONFIG.statuses[b.st]}</span></div><p class="mut">${pk ? (b.date ? dt(b.date) : b.who || '') : dt(b.from) + ' — ' + dt(b.to) + ', ' + b.time}</p><b class="gold">${fmt(b.total)}</b></div>`; }).join('') : empty('file', 'Заявок пока нет', 'Здесь будет всё, что вы отправите менеджеру.')}` }; };

VIEWS.packages = async () => { await API.getPackages(); return { html: `${bk()}<h1>Пакеты услуг</h1><p class="mut" style="margin:8px 0 16px">Готовые наборы для свадьбы, выходных и подарка. Заявку подтвердит менеджер, оплата на месте.</p>${pkgRows()}` }; };
VIEWS.pkg = async id => {
  const x = CONFIG.packages.find(k => k.id === id), p = await API.getProfile();
  return { html: `${bk()}<span class="gold-i">${I(x.icon, 32)}</span><h1 style="margin-top:8px">${x.t}</h1><p class="mut">${x.d}</p>
  <div class="card" style="margin-top:16px"><h3 style="margin-bottom:8px">Что входит</h3>${x.inc.map(i => `<div class="row" style="padding:4px 0"><span class="gold-i">${I('check', 18)}</span>${i}</div>`).join('')}</div>
  <div class="card"><h3 style="margin-bottom:8px">Заявка</h3><select id="tier">${x.tiers.map((t, k) => `<option value="${k}">${t.t} · ${fmt(t.p)}</option>`).join('')}</select>
  ${x.date ? `<p class="hint" style="margin-top:8px">${x.date}</p><input type="date" id="pd" min="${day(1)}" value="${day(7)}">` : ''}
  ${x.name ? `<p class="hint" style="margin-top:8px">${x.name}</p><input type="text" id="pn" maxlength="40">` : ''}
  <p class="hint" style="margin-top:8px">Пожелания</p><input type="text" id="pc" maxlength="120"><p class="hint" id="warn" style="color:var(--red)"></p></div>
  <div class="card glow">${x.disc ? `<div class="row sp"><span class="mut">Скидка ${p.lv.id} ${p.lv.disc}%</span><b id="t2"></b></div>` : ''}<div class="row sp"><span>Итого</span><span class="num" id="t3"></span></div></div>
  <p class="hint">Заявку подтвердит менеджер, оплата на месте.</p><button class="btn p" data-a="pkgSubmit" data-id="${x.id}">Отправить заявку</button>`,
  after() { const calc = () => { const b = x.tiers[$('#tier').value].p, d = x.disc ? b * p.lv.disc / 100 : 0; if ($('#t2')) $('#t2').textContent = '−' + fmt(d); $('#t3').textContent = fmt(b - d); S.total = b - d; }; $('#tier').onchange = calc; calc(); } };
};
VIEWS.profile = async () => {
  const [p, bks, prz, sp] = await Promise.all([API.getProfile(), API.getBookings(), API.getMyPrizes(), API.getSpinState()]), n = DB.notif;
  return { html: `<div class="hd">${logo()}</div><div class="row" style="gap:16px;margin-bottom:16px">${avatar(p).replace('class="av"', 'class="av" style="margin:0;width:64px;height:64px"')}<div><h1 style="font-size:20px">${p.name}</h1><span class="badge">${p.lv.id}</span><div class="hint">С нами с ${dt(p.since)}</div></div></div>
  <div class="card">${[['Номер карты', p.num], ['Telegram', p.user ? '@' + p.user : '—'], ['Сумма аренд', fmt(p.rent)], ['Скидка по карте', p.lv.disc + '%']].map(r => `<div class="row sp" style="padding:8px 0;border-bottom:1px solid #1c1c1c"><span class="mut">${r[0]}</span><b>${r[1]}</b></div>`).join('')}
  </div><div class="card"><h3 style="margin-bottom:16px">Ваша активность</h3><div class="row" style="text-align:center">${[[bks.length, 'заявок'], [prz.length, 'призов'], [sp.n, 'попыток рулетки']].map((x, k) => `<div style="flex:1;${k ? 'border-left:1px solid var(--line)' : ''}"><div class="num">${x[0]}</div><div class="hint">${x[1]}</div></div>`).join('')}</div>
  <button class="btn" data-a="go" data-v="prizes">Мои призы</button><button class="btn" data-a="tab" data-v="club">Карта участника в Club</button></div>
  <button class="li" data-a="go" data-v="bookings">${I('file')}<span style="flex:1">История аренд и заявок</span>${I('chev')}</button>
  <div class="card" style="margin-top:16px"><span class="gold-i">${I('gift', 28)}</span><h3 style="margin:8px 0">Приведите друга в клуб</h3><p class="mut">За каждого друга, который придёт по вашей ссылке, вы получите ещё одну попытку.</p>
  <div class="row sp card" style="margin:16px 0 0;padding:8px 16px;border-style:dashed"><code>${p.ref}</code><button data-a="copy" data-v="${p.ref}" style="background:none;border:0;color:var(--g)">${I('copy')}</button></div>
  <button class="btn p" data-a="invite">${I('send', 18)} Пригласить друга</button><p class="hint" style="margin-top:8px">Пока никто не пришёл по вашей ссылке. Друзья и награды будут видны здесь.</p></div>
  <div class="card"><h3>Уведомления и день рождения</h3><p class="hint">В день рождения вас ждёт бесплатная попытка рулетки на любом уровне и особая акция. Дату можно указать один раз, позже её изменит только менеджер.</p><input type="date" id="bd" value="${DB.birthday}" ${DB.birthday ? 'disabled' : ''} style="margin-top:8px">
  ${[['offers', 'Акции и предложения'], ['routes', 'Новые маршруты'], ['status', 'Статусы заявок'], ['prizes', 'Срок действия призов']].map(x => `<label class="sw"><span>${x[1]}</span><input type="checkbox" data-a="nt" data-k="${x[0]}" ${n[x[0]] ? 'checked' : ''}></label>`).join('')}</div>
  <button class="li" data-a="mgr">${I('send')}<span style="flex:1">Написать менеджеру</span>${I('chev')}</button>
  ${[['rules', 'Правила Prime Drive Club'], ['privacy', 'Политика конфиденциальности'], ['pd', 'Обработка персональных данных']].map(x => `<button class="li" data-a="go" data-v="info" data-k="${x[0]}"><span style="flex:1">${x[1]}</span>${I('chev')}</button>`).join('')}`,
  after() { $('#bd').onchange = e => API.saveSettings({ birthday: e.target.value }).then(() => { toast('Дата сохранена'); render(); }); } };
};

/* ===== 6. РОУТЕР И ДЕЙСТВИЯ ===== */
const NAV = [['home', 'Главная', 'home'], ['club', 'Club', 'layers'], ['cars', 'Аренда авто', 'car'], ['profile', 'Профиль', 'user']];
async function render() {
  const t = ++S.tok, cur = S.stack[S.stack.length - 1] || { n: S.tab };
  $('#app').innerHTML = '<div class="sk"></div><div class="sk"></div><div class="sk"></div>'; window.scrollTo(0, 0);
  const v = await VIEWS[cur.n](cur.a); if (t !== S.tok) return;
  $('#app').innerHTML = `<div class="scr" data-screen="${cur.n}">${v.html}</div>`; if (v.after) v.after(); bars(); bindOffers();
  $('#nav').innerHTML = NAV.map(n => `<button class="${n[0] === S.tab ? 'on' : ''}" data-a="tab" data-v="${n[0]}">${I(n[2], 22)}${n[1]}</button>`).join('');
  try { S.stack.length ? tg.BackButton.show() : tg.BackButton.hide(); } catch (e) {}
}
const toast = m => { const e = document.createElement('div'); e.className = 'toast'; e.textContent = m; document.body.appendChild(e); setTimeout(() => e.remove(), 2200); };
const modal = (h, st = '') => { const o = document.createElement('div'); o.className = 'ov'; o.innerHTML = `<div class="sheet" style="${st}">${h}</div>`; o.onclick = e => { if (e.target === o || e.target.closest('[data-close]')) o.remove(); }; document.body.appendChild(o); return o; };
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
  async offer(d) { await API.activateOffer(+d.id); hap('medium'); toast('Акция активирована'); render(); },
  copy(d) { (navigator.clipboard ? navigator.clipboard.writeText(d.v) : Promise.reject()).catch(() => {}); hap(); toast('Скопировано'); },
  invite: async () => { const p = await API.getProfile(); share('Заходи в Prime Drive Club по моей ссылке', `https://t.me/${CONFIG.bot}?start=${p.ref}`); },
  mgr(d) {
    const car = CONFIG.cars.find(c => c.id == d.id);
    const draft = car ? '?text=' + encodeURIComponent(`Здравствуйте! Подскажите стоимость и доступные даты аренды ${car.name}.`) : '';
    const u = 'https://t.me/' + CONFIG.manager + draft; tg ? tg.openTelegramLink(u) : window.open(u, '_blank'); },
  nt(d, el) { API.saveSettings({ notif: { [d.k]: el.checked } }); tick(); },
  async pkgSubmit(d) { const x = CONFIG.packages.find(k => k.id === d.id), n = $('#pn');
    if (n && !n.value.trim()) { $('#warn').textContent = 'Укажите имя получателя'; return; }
    await API.createPackageRequest({ pkg: x.id, tier: x.tiers[$('#tier').value].t, date: $('#pd') ? $('#pd').value : '', who: n ? n.value.trim() : '', note: $('#pc').value.trim(), total: S.total });
    hap('medium'); toast('Заявка отправлена'); S.stack = [{ n: 'bookings' }]; render(); },
  async submit(d) { const b = { carId: +d.id, from: $('#d1').value, to: $('#d2').value, time: $('#tm').value, total: S.total, opts: [...document.querySelectorAll('.op:checked')].map(o => o.value) };
    $('#go').disabled = true; await API.createBooking(b); hap('medium'); toast('Заявка отправлена'); S.stack = [{ n: 'bookings' }]; render(); },
  async spin() {
    if (S.spin) return; S.spin = 1; $('#sb').disabled = true; hap('medium'); let r;
    try { r = await API.spinRoulette(); } catch (e) { toast(e.message); S.spin = 0; return; }
    await animateTo(r.index); S.spin = 0; try { tg.HapticFeedback.notificationOccurred(r.prize.win ? 'success' : 'warning'); } catch (e) {}
    if (r.prize.win) confetti();
    modal(`<div class="gold-i">${I(r.prize.win ? 'gift' : 'ticket', 40)}</div><h2 style="margin:8px 0">${r.prize.win ? 'Вы выиграли' : 'Сегодня без приза'}</h2><p style="font-size:18px;margin-bottom:8px">${r.prize.t}</p>${r.code ? `<code class="gold">${r.code}</code><p class="hint">Действует 30 дней</p>` : '<p class="mut">Новая попытка появится чуть позже.</p>'}
    <button class="btn p" data-close data-a="${r.code ? 'go' : 'noop'}" data-v="prizes">${r.code ? 'Забрать приз' : 'Закрыть'}</button>${r.code ? `<button class="btn" data-a="shr" data-v="${r.prize.t}">Поделиться</button>` : ''}`);
    render();
  },
  shr(d) { share('Мой выигрыш в Prime Drive Club: ' + d.v, `https://t.me/${CONFIG.bot}`); }, noop() {}
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && b.tagName !== 'SELECT' && b.tagName !== 'INPUT' && act[b.dataset.a]) act[b.dataset.a](b.dataset, b); });
document.addEventListener('change', e => { const b = e.target.closest('[data-a]'); if (b && (b.tagName === 'SELECT' || b.tagName === 'INPUT') && act[b.dataset.a]) act[b.dataset.a](b.dataset, b); });
try { tg.BackButton.onClick(() => act.back()); } catch (e) {}

/* ===== 7. РУЛЕТКА: отрисовка и физика ===== */
function drawWheel() {
  const cv = $('#wc'); if (!cv) return; const d = window.devicePixelRatio || 1, x = cv.getContext('2d'), a = Math.PI / 4;
  cv.width = cv.height = 300 * d; x.setTransform(d, 0, 0, d, 150 * d, 150 * d);
  CONFIG.prizes.forEach((p, i) => {
    x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 138, -Math.PI / 2 + i * a, -Math.PI / 2 + (i + 1) * a); x.closePath();
    const g = x.createRadialGradient(0, 0, 20, 0, 0, 138); g.addColorStop(0, i % 2 ? '#1b150a' : '#0d0d0d'); g.addColorStop(1, i % 2 ? '#2e2310' : '#181818'); x.fillStyle = g; x.fill(); x.strokeStyle = '#C0C0C0'; x.lineWidth = 2; x.stroke();
    x.save(); x.rotate(-Math.PI / 2 + (i + .5) * a); x.fillStyle = p.win ? '#F5D77A' : '#A8A8A8'; x.font = '13px "Russo One",sans-serif'; x.textAlign = 'right'; x.fillText(p.s, 126, 5); x.restore();
  });
  const g2 = x.createLinearGradient(-144, -144, 144, 144); g2.addColorStop(0, '#F7E08A'); g2.addColorStop(.5, '#D4AF37'); g2.addColorStop(1, '#8E6B14');
  x.beginPath(); x.arc(0, 0, 144, 0, 7); x.lineWidth = 8; x.strokeStyle = g2; x.stroke();
}
let AC; const beep = () => { if (!DB.sound) return; try { AC = AC || new AudioContext(); const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = 1400; g.gain.value = .04; o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + .03); } catch (e) {} };
function animateTo(idx) { // идёт к сектору, который уже выбран spinRoulette()
  return new Promise(res => {
    const jit = (Math.random() - .5) * 28, from = S.rot, to = from + 360 * 6 + ((((-(idx * 45 + 22.5 + jit) - from) % 360) + 360) % 360), T = 5400, t0 = performance.now(), cv = $('#wc'), pt = $('#ptr'); let last = -1;
    const ease = t => t < .15 ? Math.pow(t / .15, 2) * .06 : .06 + .94 * (1 - Math.pow(1 - (t - .15) / .85, 3.2));
    (function f(now) {
      const t = Math.min(1, (now - t0) / T); S.rot = from + (to - from) * ease(t); cv.style.transform = `rotate(${S.rot}deg)`;
      const s = Math.floor((((-S.rot) % 360) + 360) % 360 / 45); if (s !== last) { if (last >= 0) { tick(); beep(); pt.classList.remove('tick'); void pt.offsetWidth; pt.classList.add('tick'); } last = s; }
      t < 1 ? requestAnimationFrame(f) : res();
    })(t0);
  });
}
function confetti() {
  const c = $('#cf'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight; const cols = ['#F7E08A', '#D4AF37', '#8E6B14', '#C0C0C0'];
  const ps = Array.from({ length: 90 }, () => ({ x: innerWidth / 2, y: innerHeight * .45, vx: (Math.random() - .5) * 12, vy: -Math.random() * 12 - 3, s: 3 + Math.random() * 4, c: cols[Math.random() * 4 | 0], r: Math.random() * 6 }));
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; let n = 0;
  (function f() { x.clearRect(0, 0, c.width, c.height); ps.forEach(p => { p.vy += .3; p.x += p.vx; p.y += p.vy; p.r += .2; x.fillStyle = p.c; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillRect(-p.s, -p.s / 2, p.s * 2, p.s); x.restore(); }); ++n < 120 ? requestAnimationFrame(f) : x.clearRect(0, 0, c.width, c.height); })();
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
