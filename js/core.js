/*
 * Время, форматирование, календарь (.ics), хранилище.
 */
(function () {
  'use strict';

  const SEC = 1000;
  const MIN = 60 * SEC;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;

  /* Разбор даты из data.js: без смещения — местное время зрителя, со смещением — абсолютный момент */
  const WHEN_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?\s*(Z|[+-]\d{2}:?\d{2})?$/;

  function parseWhen(value) {
    const m = WHEN_RE.exec(String(value || '').trim());
    if (!m) return NaN;
    const y = +m[1], mo = +m[2] - 1, d = +m[3];
    const h = +(m[4] || 0), mi = +(m[5] || 0), s = +(m[6] || 0);
    const z = m[7];
    if (!z) return new Date(y, mo, d, h, mi, s).getTime();
    let offset = 0;
    if (z !== 'Z') {
      const sign = z[0] === '-' ? -1 : 1;
      offset = sign * (+z.slice(1, 3) * 60 + +z.slice(-2));
    }
    return Date.UTC(y, mo, d, h, mi, s) - offset * MIN;
  }

  const isFloating = (value) => !/(Z|[+-]\d{2}:?\d{2})\s*$/.test(String(value || '').trim());

  /* Сдвиг времени для проверки: ?now=2026-11-18T23:59:50 */
  let shift = 0;
  try {
    const forced = new URLSearchParams(location.search).get('now');
    if (forced) {
      const t = parseWhen(forced);
      if (!isNaN(t)) shift = t - Date.now();
    }
  } catch (e) { /* без сдвига */ }
  const now = () => Date.now() + shift;

  const I18N = window.TMI18N;
  const t = I18N.t;

  /* Склонения: у русских слов три формы (1 день, 2 дня, 5 дней), у английских две (1 day, 2 days) */
  function plural(n, forms) {
    if (forms.length === 2) return Math.abs(n) === 1 ? forms[0] : forms[1];
    const a = Math.abs(n) % 100;
    const b = a % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b > 1 && b < 5) return forms[1];
    if (b === 1) return forms[0];
    return forms[2];
  }

  const UNITS_BY_LANG = {
    ru: {
      d: ['день', 'дня', 'дней'],
      h: ['час', 'часа', 'часов'],
      m: ['минута', 'минуты', 'минут'],
      s: ['секунда', 'секунды', 'секунд'],
      mAcc: ['минуту', 'минуты', 'минут']    // «через минуту»
    },
    en: {
      d: ['day', 'days'],
      h: ['hour', 'hours'],
      m: ['minute', 'minutes'],
      s: ['second', 'seconds'],
      mAcc: ['minute', 'minutes']
    }
  };
  const UNITS = {};   // наполняется под текущий язык в setupLang()

  /* Остаток времени. Округляем секунды вверх: за полсекунды до релиза таймер показывает 1, а не 0 */
  function parts(ms) {
    let t = Math.max(0, Math.ceil(ms / SEC));
    const d = Math.floor(t / 86400); t -= d * 86400;
    const h = Math.floor(t / 3600); t -= h * 3600;
    const m = Math.floor(t / 60);
    const s = t - m * 60;
    return { d, h, m, s };
  }

  const pad = (n) => String(n).padStart(2, '0');

  /* Форматирование дат — под язык интерфейса; форматтеры пересоздаются при смене языка */
  let df = {};

  function makeFormatters(locale) {
    const f = (opts) => new Intl.DateTimeFormat(locale, opts);
    return {
      long: f({ day: 'numeric', month: 'long', year: 'numeric' }),
      week: f({ weekday: 'long' }),
      weekShort: f({ weekday: 'short' }),
      time: f({ hour: '2-digit', minute: '2-digit' }),
      clock: f({ hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      short: f({ day: 'numeric', month: 'short' }),
      month: f({ month: 'short' }),
      monthLong: f({ month: 'long' })
    };
  }

  function longDate(ts) {
    // November 19, 2026 — месяц и число не разрываются переносом
    if (I18N.lang !== 'ru') return df.long.format(new Date(ts)).replace(/^(\S+) (\d)/, '$1\u00a0$2');
    const p = {};
    df.long.formatToParts(new Date(ts)).forEach((x) => { p[x.type] = x.value; });
    return `${p.day} ${p.month} ${p.year}`;                          // 19 ноября 2026, без «г.»
  }

  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const weekday = (ts) => df.week.format(new Date(ts));
  const weekdayShort = (ts) => df.weekShort.format(new Date(ts)).replace('.', '');
  const keepAmPm = (s) => s.replace(/\s+(?=[AP]M\b)/i, '\u00a0');   // «12:00 AM» не разрывается
  const time = (ts) => keepAmPm(df.time.format(new Date(ts)));
  const clock = (ts) => keepAmPm(df.clock.format(new Date(ts)));
  const shortDate = (ts) => df.short.format(new Date(ts)).replace('.', '');
  const monthShort = (ts) => df.month.format(new Date(ts)).replace('.', '');

  function zoneLabel(ts) {
    const off = -new Date(ts).getTimezoneOffset();
    const a = Math.abs(off);
    const h = Math.floor(a / 60);
    const m = a % 60;
    return 'UTC' + (off >= 0 ? '+' : '−') + h + (m ? ':' + pad(m) : '');
  }

  function zoneName() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; }
  }

  /* «через 4 дня», «3 часа назад» / «in 4 days», «3 hours ago» */
  function relative(ms) {
    const abs = Math.abs(ms);
    if (abs < MIN) return ms >= 0 ? t('rel.soon') : t('rel.now');
    let n, forms;
    if (abs < HOUR) { n = Math.max(1, Math.floor(abs / MIN)); forms = UNITS.mAcc; }
    else if (abs < DAY) { n = Math.floor(abs / HOUR); forms = UNITS.h; }
    else { n = Math.floor(abs / DAY); forms = UNITS.d; }
    const x = n + ' ' + plural(n, forms);
    return ms >= 0 ? t('rel.in', { x }) : t('rel.ago', { x });
  }

  /* ---------- .ics ---------- */

  const enc = new TextEncoder();

  function fold(line) {
    if (enc.encode(line).length <= 75) return line;
    let out = '';
    let cur = '';
    let bytes = 0;
    let limit = 75;
    for (const ch of line) {
      const b = enc.encode(ch).length;
      if (bytes + b > limit) {
        out += cur + '\r\n ';
        cur = '';
        bytes = 0;
        limit = 74;
      }
      cur += ch;
      bytes += b;
    }
    return out + cur;
  }

  const icsText = (s) => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

  function icsUTC(ts) {
    const d = new Date(ts);
    return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' +
      pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + 'Z';
  }

  function icsLocalDate(ts) {
    const d = new Date(ts);
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
  }

  function icsLocal(ts) {
    const d = new Date(ts);
    return icsLocalDate(ts) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
  }

  function ics(ev) {
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//T-MINUS//Release countdown//RU',
      'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      'UID:' + ev.id + '@t-minus', 'DTSTAMP:' + icsUTC(Date.now())
    ];
    const d = new Date(ev.at);
    const midnight = d.getHours() === 0 && d.getMinutes() === 0;
    if (ev.floating && midnight) {
      const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
      lines.push('DTSTART;VALUE=DATE:' + icsLocalDate(ev.at), 'DTEND;VALUE=DATE:' + icsLocalDate(next));
    } else if (ev.floating) {
      lines.push('DTSTART:' + icsLocal(ev.at), 'DURATION:PT1H');
    } else {
      lines.push('DTSTART:' + icsUTC(ev.at), 'DURATION:PT1H');
    }
    const about = [ev.description, ev.platforms && ev.platforms.length ? t('ics.platforms') + ev.platforms.join(', ') : '', ev.status === 'estimated' ? t('ics.estimate') : '']
      .filter(Boolean).join('\n');
    lines.push('SUMMARY:' + icsText(ev.title), 'DESCRIPTION:' + icsText(about));
    if (ev.source && ev.source.url) lines.push('URL:' + ev.source.url);
    lines.push(
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText(ev.title),
      'TRIGGER:' + (ev.floating && midnight ? '-PT6H' : '-PT1H'), 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    );
    return lines.map(fold).join('\r\n') + '\r\n';
  }

  function download(name, text, type) {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /* ---------- хранилище ---------- */

  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
    },
    remove(key) {
      try { localStorage.removeItem(key); } catch (e) { /* нет доступа — не страшно */ }
    }
  };

  /* ---------- события ---------- */

  const KIND_BY_LANG = {
    ru: {
      game: { label: 'Игра', plural: 'Игры', done: 'Вышла' },
      update: { label: 'Обновление', plural: 'Обновления', done: 'Вышло' },
      event: { label: 'Событие', plural: 'События', done: 'Состоялось' },
      personal: { label: 'Мой таймер', plural: 'Мои', done: 'Время пришло' }
    },
    en: {
      game: { label: 'Game', plural: 'Games', done: 'Out now' },
      update: { label: 'Update', plural: 'Updates', done: 'Live' },
      event: { label: 'Event', plural: 'Events', done: 'Took place' },
      personal: { label: 'My timer', plural: 'Mine', done: 'Time’s up' }
    }
  };
  const KIND = {};   // наполняется под текущий язык в setupLang()

  function setupLang() {
    const lang = I18N.lang;
    df = makeFormatters(I18N.locale);
    Object.assign(UNITS, UNITS_BY_LANG[lang] || UNITS_BY_LANG.ru);
    Object.assign(KIND, KIND_BY_LANG[lang] || KIND_BY_LANG.ru);
  }
  setupLang();
  I18N.onChange(setupLang);   // core подписан первым: к перерисовке всё уже на новом языке

  const FALLBACK_PALETTE = { sky: ['#14081f', '#5a1d4f', '#f0703f'], sun: '#ffd27a', sil: '#0c0612', accent: '#ffc13b' };

  /* Событие для текущего языка: поля из raw.en (описание, примечание о времени, переносы…)
     заменяют русские; если перевода нет, остаётся русский текст */
  /* Релиз без точной даты: "2027" (только год) или "2027-03" (известен месяц) */
  const WINDOW_RE = /^(\d{4})(?:-(\d{2}))?$/;

  function parseWindow(value) {
    const m = WINDOW_RE.exec(String(value || '').trim());
    if (!m) return null;
    const year = +m[1];
    const month = m[2] ? +m[2] - 1 : null;
    const from = new Date(year, month == null ? 0 : month, 1).getTime();
    const to = new Date(year, month == null ? 12 : month + 1, 1).getTime() - 1;
    return { year, month, from, to };
  }

  /* «2027» / «Март 2027» — для крупной надписи и подписей */
  function windowText(win) {
    if (win.month == null) return String(win.year);
    return cap(df.monthLong.format(new Date(win.year, win.month, 1))) + ' ' + win.year;
  }

  function normalize(source) {
    const loc = I18N.lang !== 'ru' && source[I18N.lang];
    const raw = loc ? Object.assign({}, source, loc) : source;
    let at = parseWhen(raw.release);
    let tba = null;
    if (isNaN(at)) {
      tba = parseWindow(raw.release);
      if (!tba) {
        console.warn('[T-MINUS] Неверная дата у события', raw.id, raw.release);
        return null;
      }
      at = tba.to;   // для порядка: такое событие стоит после всех, что выйдут в этом окне
    }
    const pal = Object.assign({}, FALLBACK_PALETTE, raw.palette || {});
    if (!Array.isArray(pal.sky) || pal.sky.length < 3) pal.sky = FALLBACK_PALETTE.sky;
    return Object.assign({}, raw, {
      kind: KIND[raw.kind] ? raw.kind : 'game',
      status: raw.status === 'estimated' ? 'estimated' : 'confirmed',
      at,
      tba,
      floating: !tba && isFloating(raw.release),
      platforms: raw.platforms || [],
      history: raw.history || [],
      palette: pal,
      scene: raw.scene || 'coast',
      glyph: raw.glyph || (raw.short || raw.title || '?').slice(0, 3),
      short: raw.short || raw.title
    });
  }

  window.TM = {
    SEC, MIN, HOUR, DAY,
    now, parseWhen, isFloating, plural, UNITS, parts, pad,
    longDate, weekday, weekdayShort, time, clock, shortDate, monthShort, cap,
    zoneLabel, zoneName, relative, windowText,
    ics, download, store, KIND, normalize
  };
})();
