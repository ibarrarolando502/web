/*
 * T-MINUS — список релизов.
 *
 * Чтобы добавить событие, скопируйте любой объект и поменяйте поля.
 *
 * release   — дата и время выхода. Если точной даты нет: "2027" (только год) или "2027-03" (месяц) —
 *             тогда вместо отсчёта показывается окно выхода, а событие не попадает в календарь.
 *             "2026-11-19T00:00"        → по местному времени зрителя (полночь у каждого своя)
 *             "2026-12-16T11:00+08:00"  → один момент для всего мира (со смещением UTC)
 * status    — "confirmed" (дата объявлена) или "estimated" (прогноз по циклу обновлений)
 * kind      — "game" | "update" | "event"
 * history   — необязательно: прежние даты и окна релиза, если игру переносили
 * art       — официальный арт (необязательно): src — картинка 2560 px по ширине,
 *             small — копия 1280 px, xl — 3840 px для плотных экранов (ретина, 4K),
 *             pos — какую часть кадра держать при обрезке ("60% 20%": правее и ближе к верху),
 *             ratio — пропорции, если не 16:9; tile — своя картинка для плитки { src, pos, ratio };
 *             credit — чей арт
 * ost       — главная тема (необязательно): { artist, title, src, youtube }. src — файл в assets/ost (AAC .m4a),
 *             youtube — код официального видео из ссылки youtube.com/watch?v=КОД: по нему ссылка «YouTube»
 *             в описании и запасной вариант, если файл не загрузится (необязательно).
 *             Звучит на странице игры и на главном экране — у той игры, что там стоит. Как сделать файл — в README
 * scene     — пейзаж, если арта нет или он не загрузился: "coast" | "peaks" | "orbit" | "metro" | "wilds"
 * palette   — небо сверху, посередине, у горизонта; солнце/луна; силуэты; акцент
 * en        — английская версия текстов: description, timeNote, history, short, studio, platforms.
 *             Если перевода нет, в английском интерфейсе останется русский текст.
 * featured  — кандидат на главный экран
 * size      — плитка в коллаже: "big" | "wide" | "tall" (необязательно)
 *
 * Даты проверены 14 ноября 2026 года.
 */
window.TMINUS_CHECKED = '2026-11-14';

window.TMINUS_EVENTS = [
  {
    id: 'gta-vi',
    title: 'Grand Theft Auto VI',
    short: 'GTA VI',
    glyph: 'VI',
    kind: 'game',
    studio: 'Rockstar Games',
    platforms: ['PS5', 'Xbox Series X|S'],
    release: '2026-11-19T00:00',
    status: 'confirmed',
    timeNote: 'Отсчёт до полуночи по вашему времени',
    history: ['Осень 2025', '26 мая 2026'],
    scene: 'coast',
    palette: { sky: ['#1d0b3a', '#8f1f6b', '#ff7b47'], sun: '#ffd27a', sil: '#14061f', accent: '#ff3f8e' },
    art: { src: 'assets/art/gta-vi.webp', small: 'assets/art/gta-vi-s.webp', xl: 'assets/art/gta-vi-xl.webp', pos: '58% 10%', credit: 'Rockstar Games' },
    ost: { artist: 'Justice', title: 'Flower In A Hurricane', src: 'assets/ost/gta-vi-flower-in-a-hurricane.m4a', youtube: '5dPwBWvmcbQ' },
    featured: true,
    size: 'big',
    description: 'Вайс-Сити и штат Леонида, двое героев — Лусия и Джейсон. Релиз переносили дважды. Версия для PC пока не анонсирована.',
    en: {
      timeNote: 'Counting down to midnight your time',
      history: ['Fall 2025', 'May 26, 2026'],
      description: 'Vice City and the state of Leonida, with two leads — Lucia and Jason. The release slipped twice. A PC version hasn’t been announced yet.'
    },
    source: { label: 'rockstargames.com/VI', url: 'https://www.rockstargames.com/VI' }
  },
  {
    id: 'dawn-of-war-4',
    title: 'Warhammer 40,000: Dawn of War IV',
    short: 'Dawn of War IV',
    glyph: 'IV',
    kind: 'game',
    studio: 'King Art Games',
    platforms: ['PC'],
    release: '2026-12-03T00:00',
    status: 'confirmed',
    timeNote: 'Время выхода не объявлено — отсчёт до полуночи',
    scene: 'metro',
    palette: { sky: ['#0b0d12', '#3a2420', '#c4552b'], sun: '#ffb46b', sil: '#08080b', accent: '#ff6a2b' },
    art: { src: 'assets/art/dawn-of-war-4.webp', small: 'assets/art/dawn-of-war-4-s.webp', xl: 'assets/art/dawn-of-war-4-xl.webp', ratio: 1.6, pos: '66% 40%', credit: 'KING Art, Deep Silver' },
    ost: { artist: 'Doyle W. Donehoo', title: 'Angels of Death', src: 'assets/ost/dawn-of-war-4.m4a', youtube: 'CJXAtLS49q0' },
    size: 'tall',
    description: 'Возвращение классической RTS по вселенной Warhammer 40,000.',
    en: {
      timeNote: 'Release time not announced — counting down to midnight',
      description: 'The classic Warhammer 40,000 real-time strategy series returns.'
    },
    source: { label: 'Steam', url: 'https://store.steampowered.com/search/?term=Dawn+of+War+IV' }
  },
  {
    id: 'mh-wilds-switch-2',
    title: 'Monster Hunter Wilds',
    short: 'MH Wilds',
    glyph: 'MH',
    kind: 'game',
    studio: 'Capcom',
    platforms: ['Switch 2'],
    release: '2026-12-04T00:00',
    status: 'confirmed',
    timeNote: 'Время выхода не объявлено — отсчёт до полуночи',
    scene: 'peaks',
    palette: { sky: ['#2b1a12', '#a3542a', '#f2b05e'], sun: '#fff0c2', sil: '#1a0e08', accent: '#ffb03b' },
    art: { src: 'assets/art/mh-wilds-switch-2.webp', small: 'assets/art/mh-wilds-switch-2-s.webp', xl: 'assets/art/mh-wilds-switch-2-xl.webp', pos: '48% 40%', credit: 'Capcom' },
    ost: { artist: 'Capcom Sound Team', title: 'Monster Hunter Wilds Main Theme', src: 'assets/ost/mh-wilds.m4a', youtube: '9RBJche61_o' },
    description: 'Охотничий экшен Capcom 2025 года выходит на Nintendo Switch 2.',
    en: {
      timeNote: 'Release time not announced — counting down to midnight',
      description: 'Capcom’s 2025 hunting action game comes to Nintendo Switch 2.'
    },
    source: { label: 'monsterhunter.com', url: 'https://www.monsterhunter.com/wilds/' }
  },
  {
    id: 'the-game-awards-2026',
    title: 'The Game Awards 2026',
    short: 'TGA 2026',
    glyph: 'TGA',
    kind: 'event',
    studio: 'Peacock Theater, Лос-Анджелес',
    platforms: ['Трансляция'],
    release: '2026-12-10T17:00-08:00',
    status: 'confirmed',
    timeNote: '10 декабря в 17:00 по Лос-Анджелесу — в Европе и России это уже ночь на 11-е',
    scene: 'metro',
    palette: { sky: ['#05060f', '#1b1446', '#c03a8a'], sun: '#ffe9a8', sil: '#04040a', accent: '#ffd23f' },
    art: { src: 'assets/art/the-game-awards-2026.webp', small: 'assets/art/the-game-awards-2026-s.webp', xl: 'assets/art/the-game-awards-2026-xl.webp', pos: '50% 18%', tile: { src: 'assets/art/the-game-awards-2026-tile.webp', ratio: 0.73, pos: '50% 30%' }, credit: 'The Game Awards' },
    featured: true,
    size: 'tall',
    description: 'Главная церемония индустрии: «Игра года» и анонсы. Дата подтверждена Джеффом Кейли.',
    en: {
      studio: 'Peacock Theater, Los Angeles',
      platforms: ['Livestream'],
      timeNote: 'December 10 at 5 PM Los Angeles time — already the night of the 11th in Europe',
      description: 'The industry’s biggest night: Game of the Year and world premieres. Date confirmed by Geoff Keighley.'
    },
    source: { label: 'thegameawards.com', url: 'https://thegameawards.com' }
  },
  {
    id: 'layton-new-world-of-steam',
    title: 'Professor Layton and the New World of Steam',
    short: 'Layton',
    glyph: 'L',
    kind: 'game',
    studio: 'Level-5',
    platforms: ['PS5', 'Switch', 'Switch 2', 'PC'],
    release: '2026-12-10T00:00',
    status: 'confirmed',
    timeNote: 'Время выхода не объявлено — отсчёт до полуночи',
    scene: 'metro',
    palette: { sky: ['#1a1410', '#6b4a2e', '#e8b170'], sun: '#fff1d0', sil: '#140e09', accent: '#e8b170' },
    art: { src: 'assets/art/layton-new-world-of-steam.webp', small: 'assets/art/layton-new-world-of-steam-s.webp', xl: 'assets/art/layton-new-world-of-steam-xl.webp', ratio: 3.1, pos: '66% 30%', credit: 'Level-5' },
    ost: { artist: 'Tomohito Nishiura', title: 'Professor Layton’s Theme', src: 'assets/ost/layton.m4a', youtube: 'GYlpoteRT6o' },
    description: 'Первая новая номерная часть серии больше чем за десять лет.',
    en: {
      timeNote: 'Release time not announced — counting down to midnight',
      description: 'The first new mainline entry in the series in more than a decade.'
    },
    source: { label: 'level5.co.jp', url: 'https://www.level5.co.jp' }
  },
  {
    id: 'path-of-exile-2',
    title: 'Path of Exile 2',
    short: 'PoE 2 1.0',
    glyph: '1.0',
    kind: 'game',
    studio: 'Grinding Gear Games',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    release: '2026-12-11T00:00',
    status: 'confirmed',
    timeNote: 'Время выхода не объявлено — отсчёт до полуночи',
    scene: 'wilds',
    palette: { sky: ['#06070a', '#1f1a2a', '#6e2a2a'], sun: '#e6d6ae', sil: '#050507', accent: '#d4a64a' },
    art: { src: 'assets/art/path-of-exile-2.webp', small: 'assets/art/path-of-exile-2-s.webp', xl: 'assets/art/path-of-exile-2-xl.webp', ratio: 3.1, pos: '63% 40%', credit: 'Grinding Gear Games' },
    ost: { artist: 'Kamil Orman-Janowski', title: 'The Seed of Corruption', src: 'assets/ost/path-of-exile-2.m4a', youtube: 'e3VAgMg-6iU' },
    size: 'tall',
    description: 'Полный релиз 1.0: игра выходит из раннего доступа и становится бесплатной.',
    en: {
      timeNote: 'Release time not announced — counting down to midnight',
      description: 'The full 1.0 release: the game leaves early access and goes free-to-play.'
    },
    source: { label: 'pathofexile2.com', url: 'https://pathofexile2.com' }
  },
  {
    id: 'genshin-7-3',
    title: 'Genshin Impact 7.3',
    short: 'Genshin 7.3',
    glyph: '7.3',
    kind: 'update',
    studio: 'HoYoverse',
    platforms: ['PC', 'PS5', 'Xbox', 'iOS', 'Android'],
    release: '2026-12-16T11:00+08:00',
    status: 'estimated',
    timeNote: 'Обычно сервера открываются после техработ, около 11:00 (UTC+8)',
    scene: 'peaks',
    palette: { sky: ['#0b1530', '#3d5a9a', '#b9d6f2'], sun: '#ffffff', sil: '#0a1226', accent: '#7fd3ff' },
    art: { src: 'assets/art/genshin-7-3.webp', small: 'assets/art/genshin-7-3-s.webp', xl: 'assets/art/genshin-7-3-xl.webp', pos: '50% 45%', credit: 'HoYoverse' },
    ost: { artist: 'Yu-Peng Chen', title: 'Genshin Impact Main Theme', src: 'assets/ost/genshin.m4a', youtube: 'Mcz3yZSUVI8' },
    description: 'Прогноз по шестинедельному циклу: 7.0 вышла 12 августа, 7.1 — 23 сентября, дальше каждые 42 дня. Точную дату HoYoverse назовёт на спецпрограмме.',
    en: {
      timeNote: 'Servers usually open after maintenance, around 11:00 (UTC+8)',
      description: 'Estimated from the six-week cycle: 7.0 launched on August 12, 7.1 on September 23, then a new version every 42 days. HoYoverse will confirm the date in its special program.'
    },
    source: { label: 'genshin.hoyoverse.com', url: 'https://genshin.hoyoverse.com' }
  },
  {
    id: 'hsr-4-8',
    title: 'Honkai: Star Rail 4.8',
    short: 'HSR 4.8',
    glyph: '4.8',
    kind: 'update',
    studio: 'HoYoverse',
    platforms: ['PC', 'PS5', 'iOS', 'Android'],
    release: '2026-12-23T11:00+08:00',
    status: 'estimated',
    timeNote: 'Обычно сервера открываются после техработ, около 11:00 (UTC+8)',
    scene: 'orbit',
    palette: { sky: ['#05041a', '#2a1a5e', '#d16ba5'], sun: '#ffe3f1', sil: '#06041a', accent: '#b48cff' },
    art: { src: 'assets/art/hsr-4-8.webp', small: 'assets/art/hsr-4-8-s.webp', xl: 'assets/art/hsr-4-8-xl.webp', pos: '50% 28%', credit: 'HoYoverse' },
    ost: { artist: 'HOYO-MiX', title: 'Star Rail', src: 'assets/ost/hsr.m4a', youtube: 'O72z3z8JvRA' },
    description: 'Прогноз по циклу обновлений. В версии ждут кроссовер с Zenless Zone Zero: Эллен и Астра Яо.',
    en: {
      timeNote: 'Servers usually open after maintenance, around 11:00 (UTC+8)',
      description: 'Estimated from the update cycle. The version is expected to bring the Zenless Zone Zero crossover with Ellen and Astra Yao.'
    },
    source: { label: 'hsr.hoyoverse.com', url: 'https://hsr.hoyoverse.com' }
  },
  {
    id: 'ananta',
    title: 'Ananta',
    short: 'Ananta',
    glyph: 'A',
    kind: 'game',
    studio: 'Naked Rain, NetEase',
    platforms: ['PC', 'PS5', 'iOS', 'Android'],
    release: '2027-01-15T00:00',
    status: 'confirmed',
    timeNote: 'Время выхода не объявлено — отсчёт до полуночи',
    scene: 'metro',
    palette: { sky: ['#071226', '#244f8f', '#9cc8ff'], sun: '#ffffff', sil: '#060d1c', accent: '#62b0ff' },
    art: { src: 'assets/art/ananta.webp', small: 'assets/art/ananta-s.webp', xl: 'assets/art/ananta-xl.webp', ratio: 3.1, pos: '50% 30%', credit: 'NetEase Games' },
    ost: { artist: 'milet', title: 'SEVENTH HEAVEN', src: 'assets/ost/ananta.m4a', youtube: 'oXMOFGtalPs' },
    featured: true,
    size: 'wide',
    description: 'Бесплатный городской open-world от NetEase и студии Naked Rain: два мегаполиса, паркур и погони. Дату объявили на Gamescom 2026.',
    en: {
      timeNote: 'Release time not announced — counting down to midnight',
      description: 'A free-to-play urban open world from NetEase and Naked Rain: two megacities, parkour and chases. The date was announced at Gamescom 2026.'
    },
    source: { label: 'Steam', url: 'https://store.steampowered.com/app/4814120/ANANTA/' }
  },
  {
    id: 'forza-horizon-6-ps5',
    title: 'Forza Horizon 6',
    short: 'FH6 на PS5',
    glyph: 'FH6',
    kind: 'game',
    studio: 'Playground Games',
    platforms: ['PS5'],
    release: '2027-01-26T00:00',
    status: 'confirmed',
    timeNote: 'Время выхода не объявлено — отсчёт до полуночи',
    history: ['2026'],
    scene: 'peaks',
    palette: { sky: ['#1a1033', '#c44569', '#ffb385'], sun: '#fff3d6', sil: '#160b22', accent: '#ff5d73' },
    art: { src: 'assets/art/forza-horizon-6-ps5.webp', small: 'assets/art/forza-horizon-6-ps5-s.webp', xl: 'assets/art/forza-horizon-6-ps5-xl.webp', pos: '60% 55%', credit: 'Playground Games, Xbox Game Studios' },
    ost: { artist: 'Lane 8 & Kasablanca', title: 'You', src: 'assets/ost/forza-horizon-6.m4a', youtube: 'GOvOj7meAfg' },
    description: 'Версия для PlayStation 5. В тот же день выходит первое дополнение, а владельцы Premium-издания начнут играть 21 января.',
    en: {
      short: 'FH6 on PS5',
      timeNote: 'Release time not announced — counting down to midnight',
      description: 'The PlayStation 5 version. The first expansion launches the same day, and Premium Edition owners start playing on January 21.'
    },
    source: { label: 'forza.net', url: 'https://forza.net' }
  },
  {
    id: 'genshin-7-4',
    title: 'Genshin Impact 7.4',
    short: 'Genshin 7.4',
    glyph: '7.4',
    kind: 'update',
    studio: 'HoYoverse',
    platforms: ['PC', 'PS5', 'Xbox', 'iOS', 'Android'],
    release: '2027-01-27T11:00+08:00',
    status: 'estimated',
    timeNote: 'Обычно сервера открываются после техработ, около 11:00 (UTC+8)',
    scene: 'peaks',
    palette: { sky: ['#0a0c1f', '#3a1c3f', '#d9693a'], sun: '#ffcf70', sil: '#0b0a18', accent: '#ffb347' },
    art: { src: 'assets/art/genshin-7-4.webp', small: 'assets/art/genshin-7-4-s.webp', xl: 'assets/art/genshin-7-4-xl.webp', pos: '52% 35%', credit: 'HoYoverse' },
    ost: { artist: 'Yu-Peng Chen', title: 'Genshin Impact Main Theme', src: 'assets/ost/genshin.m4a', youtube: 'Mcz3yZSUVI8' },
    featured: true,
    size: 'wide',
    description: 'Прогноз по тому же шестинедельному циклу. На версию, которая идёт в китайский Новый год, обычно выпадает Праздник морских фонарей.',
    en: {
      timeNote: 'Servers usually open after maintenance, around 11:00 (UTC+8)',
      description: 'Estimated from the same six-week cycle. The version that lands around Chinese New Year usually brings the Lantern Rite festival.'
    },
    source: { label: 'genshin.hoyoverse.com', url: 'https://genshin.hoyoverse.com' }
  },
  {
    id: 'tomb-raider-legacy-of-atlantis',
    title: 'Tomb Raider: Legacy of Atlantis',
    short: 'Tomb Raider',
    glyph: 'TR',
    kind: 'game',
    studio: 'Crystal Dynamics',
    platforms: ['PC', 'PS5', 'Xbox Series X|S', 'Switch 2'],
    release: '2027-02-12T00:00',
    status: 'confirmed',
    timeNote: 'Время выхода не объявлено — отсчёт до полуночи',
    history: ['2026'],
    scene: 'peaks',
    palette: { sky: ['#081a1a', '#1f5c4f', '#d9a441'], sun: '#fff2c4', sil: '#061412', accent: '#3fd0a6' },
    art: { src: 'assets/art/tomb-raider-legacy-of-atlantis.webp', small: 'assets/art/tomb-raider-legacy-of-atlantis-s.webp', xl: 'assets/art/tomb-raider-legacy-of-atlantis-xl.webp', pos: '47% 6%', credit: 'Crystal Dynamics, Amazon Game Studios' },
    ost: { artist: 'Nathan McCree', title: 'Tomb Raider Theme', src: 'assets/ost/tomb-raider.m4a', youtube: '9LMR_j9cXzY' },
    size: 'tall',
    description: 'Новое прочтение первой Tomb Raider 1996 года. Владельцы Deluxe-издания получат доступ на два дня раньше.',
    en: {
      timeNote: 'Release time not announced — counting down to midnight',
      description: 'A reimagining of the original 1996 Tomb Raider. Deluxe Edition owners get access two days early.'
    },
    source: { label: 'tombraider.com', url: 'https://www.tombraider.com' }
  },
  {
    id: 'persona-4-revival',
    title: 'Persona 4 Revival',
    short: 'P4 Revival',
    glyph: 'P4',
    kind: 'game',
    studio: 'Atlus',
    platforms: ['PS5', 'Xbox Series X|S', 'PC'],
    release: '2027-02-18T00:00',
    status: 'confirmed',
    timeNote: 'Время выхода не объявлено — отсчёт до полуночи',
    scene: 'metro',
    palette: { sky: ['#1a1a0a', '#6b6420', '#f4d03f'], sun: '#fff8d0', sil: '#12110a', accent: '#ffe14d' },
    art: { src: 'assets/art/persona-4-revival.webp', small: 'assets/art/persona-4-revival-s.webp', xl: 'assets/art/persona-4-revival-xl.webp', pos: '47% 80%', credit: 'Atlus, Sega' },
    ost: { artist: 'ATLUS Sound Team', title: 'Reach Out To The Truth -Revival-', src: 'assets/ost/persona-4-revival.m4a', youtube: 'mpGp_2I8eyc' },
    description: 'Полный ремейк Persona 4. С первого дня в Game Pass.',
    en: {
      timeNote: 'Release time not announced — counting down to midnight',
      description: 'A full remake of Persona 4. On Game Pass from day one.'
    },
    source: { label: 'atlus.com', url: 'https://atlus.com' }
  },
  {
    id: 'fable',
    title: 'Fable',
    short: 'Fable',
    glyph: 'F',
    kind: 'game',
    studio: 'Playground Games',
    platforms: ['PS5', 'Xbox Series X|S', 'PC'],
    release: '2027-02-23T00:00',
    status: 'confirmed',
    timeNote: 'Время выхода не объявлено — отсчёт до полуночи',
    history: ['Осень 2026'],
    scene: 'wilds',
    palette: { sky: ['#0f1a14', '#4f6b3a', '#f0c27a'], sun: '#fff1c9', sil: '#0a120d', accent: '#9be37a' },
    art: { src: 'assets/art/fable.webp', small: 'assets/art/fable-s.webp', xl: 'assets/art/fable-xl.webp', pos: '49% 52%', credit: 'Playground Games, Xbox Game Studios' },
    ost: { artist: 'Jacob Shea', title: 'Bowerstone', src: 'assets/ost/fable.m4a', youtube: 'nUawUNubXfs' },
    featured: true,
    size: 'big',
    description: 'Перезапуск серии про Альбион. Владельцы Premium-издания начнут играть 18 февраля.',
    en: {
      timeNote: 'Release time not announced — counting down to midnight',
      history: ['Fall 2026'],
      description: 'A reboot of the Albion series. Premium Edition owners start playing on February 18.'
    },
    source: { label: 'xbox.com', url: 'https://www.xbox.com/games/fable' }
  },
  {
    id: 'god-of-war-laufey',
    title: 'God of War Laufey',
    short: 'GoW Laufey',
    glyph: 'GoW',
    kind: 'game',
    studio: 'Santa Monica Studio',
    platforms: ['PS5'],
    release: '2027-05-20T00:00',
    status: 'confirmed',
    timeNote: 'Время выхода не объявлено — отсчёт до полуночи',
    history: ['16 февраля 2027'],
    scene: 'wilds',
    palette: { sky: ['#070b14', '#24344f', '#8fb3c9'], sun: '#eaf6ff', sil: '#060a12', accent: '#9fd4ff' },
    art: { src: 'assets/art/god-of-war-laufey.webp', small: 'assets/art/god-of-war-laufey-s.webp', xl: 'assets/art/god-of-war-laufey-xl.webp', pos: '55% 30%', credit: 'Sony Interactive Entertainment' },
    ost: { artist: 'Bear McCreary', title: 'God of War', src: 'assets/ost/god-of-war.m4a', youtube: 'jpyVfd8TyoI' },
    featured: true,
    size: 'wide',
    description: 'Эксклюзив PS5. 4 ноября 2026 года студия перенесла релиз на три месяца — с 16 февраля на 20 мая.',
    en: {
      timeNote: 'Release time not announced — counting down to midnight',
      history: ['February 16, 2027'],
      description: 'A PS5 exclusive. On November 4, 2026, the studio pushed the release back three months, from February 16 to May 20.'
    },
    source: { label: 'playstation.com', url: 'https://www.playstation.com' }
  },

  /* Уже вышли — остаются в разделе «Вышли» */
  {
    id: 're-veronica',
    title: 'Resident Evil Veronica',
    short: 'RE Veronica',
    glyph: 'RE',
    kind: 'game',
    studio: 'Capcom',
    platforms: ['PS5', 'Xbox Series X|S', 'Switch 2', 'PC'],
    release: '2027',                     // точная дата не объявлена: на сайте стоит год, отсчёта нет
    status: 'confirmed',
    scene: 'metro',
    palette: { sky: ['#12030a', '#5a0a1c', '#e0213f'], sun: '#ffd0d6', sil: '#0b0205', accent: '#ff3352' },
    art: { src: 'assets/art/re-veronica.webp', small: 'assets/art/re-veronica-s.webp', xl: 'assets/art/re-veronica-xl.webp', pos: '30% 60%', credit: 'Capcom' },
    size: 'tall',
    description: 'Ремейк Resident Evil Code: Veronica 2000 года. Capcom обещает выпуск в 2027 году, точную дату назовут позже.',
    en: {
      description: 'A remake of 2000’s Resident Evil Code: Veronica. Capcom targets 2027; the exact date will be announced later.'
    },
    source: { label: 'Steam', url: 'https://store.steampowered.com/app/4824610/Resident_Evil_Veronica/' }
  },
  {
    id: 'hsr-4-7',
    title: 'Honkai: Star Rail 4.7',
    short: 'HSR 4.7',
    glyph: '4.7',
    kind: 'update',
    studio: 'HoYoverse',
    platforms: ['PC', 'PS5', 'iOS', 'Android'],
    release: '2026-11-11T11:00+08:00',
    status: 'confirmed',
    scene: 'orbit',
    palette: { sky: ['#0a0620', '#3b1d6e', '#f08bb0'], sun: '#fff0f7', sil: '#080418', accent: '#ff8fd0' },
    art: { src: 'assets/art/hsr-4-7.webp', small: 'assets/art/hsr-4-7-s.webp', xl: 'assets/art/hsr-4-7-xl.webp', pos: '50% 30%', credit: 'HoYoverse' },
    ost: { artist: 'HOYO-MiX', title: 'Star Rail', src: 'assets/ost/hsr.m4a', youtube: 'O72z3z8JvRA' },
    description: 'Финал арки Планаркадии и первый играбельный Эон.',
    en: {
      description: 'The finale of the Planarcadia arc and the first playable Aeon.'
    },
    source: { label: 'hsr.hoyoverse.com', url: 'https://hsr.hoyoverse.com' }
  },
  {
    id: 'cod-mw4',
    title: 'Call of Duty: Modern Warfare 4',
    short: 'CoD MW4',
    glyph: 'MW4',
    kind: 'game',
    studio: 'Infinity Ward',
    platforms: ['PC', 'PS5', 'Xbox Series X|S', 'Switch 2'],
    release: '2026-10-23T00:00',
    status: 'confirmed',
    scene: 'metro',
    palette: { sky: ['#0d0f12', '#3c3f45', '#c96a2a'], sun: '#ffd9a8', sil: '#0a0b0d', accent: '#ff8a3d' },
    art: { src: 'assets/art/cod-mw4.webp', small: 'assets/art/cod-mw4-s.webp', xl: 'assets/art/cod-mw4-xl.webp', ratio: 3.1, pos: '57% 35%', credit: 'Activision' },
    ost: { artist: 'Stephen Barton', title: 'Modern Warfare 4', src: 'assets/ost/cod-mw4.m4a', youtube: 'VSgXO0fOJbI' },
    description: 'Ежегодный Call of Duty, впервые в день релиза на Switch 2.',
    en: {
      description: 'The yearly Call of Duty, launching on Switch 2 on day one for the first time.'
    },
    source: { label: 'callofduty.com', url: 'https://www.callofduty.com' }
  },
  {
    id: 'gears-e-day',
    title: 'Gears of War: E-Day',
    short: 'Gears E-Day',
    glyph: 'E',
    kind: 'game',
    studio: 'The Coalition',
    platforms: ['Xbox Series X|S', 'PC'],
    release: '2026-10-06T00:00',
    status: 'confirmed',
    scene: 'metro',
    palette: { sky: ['#0b0606', '#4a1414', '#d1452b'], sun: '#ffc7a8', sil: '#0a0505', accent: '#ff4d3a' },
    art: { src: 'assets/art/gears-e-day.webp', small: 'assets/art/gears-e-day-s.webp', xl: 'assets/art/gears-e-day-xl.webp', pos: '50% 38%', credit: 'The Coalition, Xbox Game Studios' },
    ost: { artist: 'Adam Lastiwka', title: 'Emergence', src: 'assets/ost/gears-e-day.m4a', youtube: 'IVBRx-WcAnQ' },
    description: 'Приквел серии: день, когда саранча вырвалась на поверхность Серы.',
    en: {
      description: 'A prequel to the series: the day the Locust broke through to the surface of Sera.'
    },
    source: { label: 'gearsofwar.com', url: 'https://www.gearsofwar.com' }
  }
];
