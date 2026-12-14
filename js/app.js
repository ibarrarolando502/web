/*
 * T-MINUS: главный экран, календарь, коллаж релизов, полноэкранный таймер.
 */
(function () {
  'use strict';

  const TM = window.TM;
  const S = window.TMStage;
  // без ost.js (например, в кэше Cloudflare ещё старая index.html) сайт работает, просто без музыки
  const Ost = window.TMOst || { hero() {}, open() {}, close() {}, url: (id) => 'https://www.youtube.com/watch?v=' + id };
  const I18N = window.TMI18N;
  const T = I18N.t;
  const esc = S.esc;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const KEY_CUSTOM = 'tminus.custom.v1';
  const KEY_PIN = 'tminus.pinned.v1';

  /* Вышедшее событие стоит на главном экране до конца дня выхода по времени зрителя: в сам день релиза
     там «Вышла», а с полуночи — отсчёт до следующего главного релиза. Так же и с закреплённым */
  function heroEnd(ev) {
    const d = new Date(ev.at);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
  }

  const PRESETS = {
    coast: { name: 'scene.coast', palette: { sky: ['#1d0b3a', '#8f1f6b', '#ff7b47'], sun: '#ffd27a', sil: '#14061f', accent: '#ff3f8e' } },
    peaks: { name: 'scene.peaks', palette: { sky: ['#0b1530', '#3d5a9a', '#b9d6f2'], sun: '#ffffff', sil: '#0a1226', accent: '#7fd3ff' } },
    orbit: { name: 'scene.orbit', palette: { sky: ['#05041a', '#2a1a5e', '#d16ba5'], sun: '#ffe3f1', sil: '#06041a', accent: '#b48cff' } },
    metro: { name: 'scene.metro', palette: { sky: ['#05060f', '#1b1446', '#c03a8a'], sun: '#ffe9a8', sil: '#04040a', accent: '#ffd23f' } },
    wilds: { name: 'scene.wilds', palette: { sky: ['#0f1a14', '#4f6b3a', '#f0c27a'], sun: '#fff1c9', sil: '#0a120d', accent: '#9be37a' } }
  };

  /* ---------- данные ---------- */

  let curated = [];   // события из data.js на текущем языке; пересобираются при смене языка
  const loadCurated = () => { curated = (window.TMINUS_EVENTS || []).map(TM.normalize).filter(Boolean); };
  loadCurated();
  let customRaw = [];
  let custom = [];
  let all = [];

  function glyphFor(title) {
    const words = title.trim().split(/\s+/).filter(Boolean);
    if (words.length > 1) return words.slice(0, 3).map((w) => Array.from(w)[0]).join('').toUpperCase();
    return (Array.from(words[0] || '?')[0] || '?').toUpperCase();
  }

  function fromCustom(c) {
    const preset = PRESETS[c.scene] || PRESETS.coast;
    return TM.normalize({
      id: c.id,
      seed: c.id,
      title: c.title,
      short: c.title,
      glyph: glyphFor(c.title),
      kind: 'personal',
      studio: '',
      platforms: [],
      release: c.release,
      timeNote: T('custom.timeNote'),
      scene: PRESETS[c.scene] ? c.scene : 'coast',
      palette: preset.palette
    });
  }

  function loadCustom() {
    const list = TM.store.get(KEY_CUSTOM, []);
    customRaw = Array.isArray(list) ? list.filter((c) => c && c.id && c.title && c.release) : [];
    custom = customRaw.map(fromCustom).filter(Boolean);
    all = curated.concat(custom);
  }

  function saveCustom() {
    const ok = TM.store.set(KEY_CUSTOM, customRaw);
    custom = customRaw.map(fromCustom).filter(Boolean);
    all = curated.concat(custom);
    return ok;
  }

  const byId = (id) => all.find((e) => e.id === id);

  function order(list, t) {
    const up = list.filter((e) => e.at > t).sort((a, b) => a.at - b.at);
    const out = list.filter((e) => e.at <= t).sort((a, b) => b.at - a.at);
    return up.concat(out);
  }

  /* ---------- общие действия ---------- */

  function toast(message, action) {
    const box = $('#toasts');
    const item = document.createElement('div');
    item.className = 'toast';
    item.innerHTML = `<span>${esc(message)}</span>`;
    let timer;
    const close = () => {
      clearTimeout(timer);
      item.classList.add('is-leaving');
      setTimeout(() => item.remove(), 250);
    };
    if (action) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'toast-action';
      b.textContent = action.label;
      b.addEventListener('click', () => { action.run(); close(); });
      item.appendChild(b);
    }
    box.appendChild(item);
    timer = setTimeout(close, action ? 7000 : 3200);
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      ta.remove();
      return ok;
    }
  }

  async function share(ev) {
    const url = location.href.split('#')[0] + '#' + ev.id;
    const text = `${ev.title} — ${ev.tba ? TM.windowText(ev.tba) : TM.relative(ev.at - TM.now())}`;
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title: ev.title, text, url });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    toast(await copy(url) ? T('toast.copied') : T('toast.copyFail', { url }));
  }

  function saveIcs(ev) {
    TM.download(ev.id + '.ics', TM.ics(ev), 'text/calendar;charset=utf-8');
    toast(T('toast.ics'));
  }

  const pinnedId = () => TM.store.get(KEY_PIN, null);

  function togglePin(ev) {
    if (pinnedId() === ev.id) {
      TM.store.remove(KEY_PIN);
      toast(T('toast.unpinned'));
    } else {
      if (!TM.store.set(KEY_PIN, ev.id)) {
        toast(T('toast.pinFail'));
        return;
      }
      toast(T('toast.pinned', { title: ev.short }));
    }
    refreshHero(true);
    if (theaterScreen && theaterScreen.event) theaterActions(theaterScreen.refs.actions, theaterScreen.event);
  }

  function button(act, label, cls) {
    return `<button class="btn ${cls || 'btn-ghost'}" type="button" data-act="${act}">${label}</button>`;
  }

  function onActions(container, getEvent) {
    container.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const ev = getEvent();
      if (!ev) return;
      const act = b.dataset.act;
      if (act === 'ics') saveIcs(ev);
      else if (act === 'share') share(ev);
      else if (act === 'open') openTheater(ev.id, true);
      else if (act === 'pin') togglePin(ev);
      else if (act === 'remove' && window.TMMine) { closeTheater(); window.TMMine.remove(ev.id); }
    });
  }

  /* ---------- главный экран ---------- */

  const heroBox = $('#hero');
  const hero = S.Screen(heroBox, {
    headingLevel: 1,
    titleId: 'heroTitle',
    renderActions(box, ev) {
      box.innerHTML =
        (ev.tba ? '' : button('ics', T('btn.ics'), 'btn-primary')) +
        (ev.kind === 'personal' ? '' : button('share', T('btn.share'))) +
        button('open', T('btn.open'));
    }
  });
  onActions(hero.refs.actions, () => hero.event);

  function pickHero(t) {
    const pin = pinnedId();
    if (pin) {
      const ev = byId(pin);
      if (ev && t < heroEnd(ev)) return { ev, kicker: T('kicker.pinned'), pinned: true };
    }
    // главный релиз — ближайшее событие с featured; вышедшее уступает место следующему после дня выхода
    const feat = all.filter((e) => e.featured && !e.tba && t < heroEnd(e)).sort((a, b) => a.at - b.at)[0];
    if (feat) return { ev: feat, kicker: T(feat.kind === 'event' ? 'kicker.featuredEvent' : 'kicker.featured') };
    const next = all.filter((e) => e.at > t && !e.tba).sort((a, b) => a.at - b.at)[0];
    if (next) return { ev: next, kicker: T('kicker.next') };
    const last = all.slice().sort((a, b) => b.at - a.at)[0];
    return last ? { ev: last, kicker: T('kicker.last') } : null;
  }

  function putHero(pick) {
    hero.show(pick.ev, { kicker: pick.kicker });
    // на главном экране звучит тема той игры, что на нём стоит: закреплённой, а если её нет — главного релиза
    Ost.hero($('#ostBar'), pick.ev);
  }

  /* Смена события на главном экране на глазах у зрителя (например, в полночь после дня релиза):
     цифры уходят за горизонт, подписи гаснут, кадр сходится в линию — и раскрывается уже с новым
     событием, как при загрузке страницы. В фоновой вкладке и при «уменьшить движение» — сразу */
  const LEAVE_MS = 650;
  let heroKey = '';
  let heroTurn = 0;   // номер смены: шаги прерванной смены ничего не трогают

  function refreshHero(force) {
    const pick = pickHero(TM.now());
    if (!pick) return;
    const key = pick.ev.id + '|' + pick.kicker;
    if (!force && key === heroKey) return;
    heroKey = key;
    const turn = ++heroTurn;
    const moved = hero.event && hero.event.id !== pick.ev.id;
    if (!moved || !ready || document.hidden || reduceMotion.matches) {
      heroBox.classList.remove('is-leaving');
      putHero(pick);
      return;
    }
    heroBox.classList.add('is-leaving');
    setTimeout(() => {
      if (turn !== heroTurn) return;
      putHero(pick);
      // кадр раскрывается, когда арт готов (но не дольше полутора секунд)
      const img = hero.refs.stage.querySelector('.st-art img');
      const art = img && img.decode ? img.decode().catch(() => {}) : null;
      Promise.race([art, new Promise((r) => setTimeout(r, 1500))]).then(() => {
        if (turn !== heroTurn) return;
        void heroBox.offsetWidth;   // новые цифры встали за горизонт — отсюда они и поднимутся
        heroBox.classList.remove('is-leaving');
      });
    }, LEAVE_MS);
  }

  /* ---------- полноэкранный таймер ---------- */

  const theater = $('#theater');
  let theaterScreen = null;
  let skipPop = false;

  /* В нижней полосе — столько же кнопок, сколько на главном экране, чтобы кадр был той же высоты;
     закрепление — под описанием */
  function theaterActions(box, ev) {
    let html = ev.tba ? '' : button('ics', T('btn.ics'), 'btn-primary');
    if (ev.kind !== 'personal') html += button('share', T('btn.share'));
    if (ev.source && ev.source.url) {
      const hint = ev.source.label ? ` title="${esc(ev.source.label)}"` : '';
      html += `<a class="btn btn-link" href="${esc(ev.source.url)}" target="_blank" rel="noopener"${hint}>${esc(T('btn.site'))}</a>`;
    }
    if (ev.kind === 'personal') html += button('remove', T('btn.remove'), 'btn-danger');
    box.innerHTML = html;
    if (theaterScreen && theaterScreen.refs.pinBox) {
      // закрепить можно то, что ещё может стоять на главном экране: вышедшее в прошлые дни туда не встанет
      const pinned = pinnedId() === ev.id;
      theaterScreen.refs.pinBox.innerHTML = TM.now() < heroEnd(ev) ? button('pin', pinned ? T('btn.unpin') : T('btn.pin')) : '';
    }
  }

  function ensureTheater() {
    if (theaterScreen) return theaterScreen;
    theaterScreen = S.Screen(theater, { headingLevel: 2, titleId: 'theaterTitle', renderActions: theaterActions });
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'theater-close';
    close.dataset.i18n = 'btn.close';
    close.textContent = T('btn.close');
    close.addEventListener('click', closeTheater);
    close.autofocus = true;   // окно игры открывается с фокусом на «Закрыть», а не на первой кнопке (плеере)
    // шапка сайта под окном игры не видна: плеер темы стоит здесь, слева от «Закрыть»
    const top = document.createElement('div');
    top.className = 'theater-top';
    const ost = document.createElement('div');
    ost.className = 'ost';
    ost.hidden = true;
    top.append(ost, close);
    theaterScreen.refs.title.parentElement.parentElement.prepend(top);
    theaterScreen.refs.ost = ost;
    // описание и закрепление — под экраном: первый экран такой же, как главный
    const about = document.createElement('div');
    about.className = 'about';
    about.innerHTML = '<div class="about-text"></div><div class="about-actions"></div>';
    theaterScreen.root.after(about);
    theaterScreen.refs.about = about.querySelector('.about-text');
    theaterScreen.refs.pinBox = about.querySelector('.about-actions');
    onActions(theaterScreen.refs.actions, () => theaterScreen.event);
    onActions(theaterScreen.refs.pinBox, () => theaterScreen.event);
    return theaterScreen;
  }

  function openTheater(id, push) {
    const ev = byId(id);
    if (!ev) return false;
    const scr = ensureTheater();
    const t = TM.now();
    const kicker = TM.KIND[ev.kind].label + (ev.tba ? T('kicker.tba') : ev.status === 'estimated' ? T('kicker.estimated') : '');
    scr.show(ev, { kicker });
    let about = ev.description ? `<p>${esc(ev.description)}</p>` : '';
    if (ev.history.length) {
      about += `<p class="about-history">${esc(T('about.delays'))} ${ev.history.map(esc).join(' → ')} → <strong>${esc(TM.longDate(ev.at))}</strong></p>`;
    }
    if (ev.at <= t) about += `<p class="about-history">${esc(TM.KIND[ev.kind].done)} ${esc(TM.relative(ev.at - t))}.</p>`;
    const credits = [];
    if (ev.art && ev.art.credit) credits.push(esc(T('about.credit', { credit: ev.art.credit })));
    if (ev.ost && ev.ost.src) {
      credits.push(esc(T('about.music', { track: `${ev.ost.artist} — ${ev.ost.title}` })) + (ev.ost.youtube
        ? ` · <a href="${esc(Ost.url(ev.ost.youtube))}" target="_blank" rel="noopener">YouTube</a>` : ''));
    }
    if (credits.length) about += `<p class="about-credit">${credits.join('<br>')}</p>`;
    scr.refs.about.innerHTML = about;
    scr.refs.about.hidden = !about;
    Ost.open(scr.refs.ost, ev);
    if (!theater.open) theater.showModal();
    document.documentElement.classList.add('has-modal');
    historyDone = false;
    if (push) history.pushState({ theater: id }, '', '#' + id);
    return true;
  }

  /* После закрытия убираем #id из адреса: шаг назад, если запись добавили мы, иначе замена */
  let historyDone = true;
  function afterTheaterClose() {
    document.documentElement.classList.remove('has-modal');
    Ost.close();
    if (historyDone) return;
    historyDone = true;
    const id = location.hash.slice(1);
    if (!id || !byId(id)) return;
    if (history.state && history.state.theater) {
      skipPop = true;
      history.back();
    } else {
      history.replaceState(null, '', location.pathname + location.search);
    }
  }

  function closeTheater() {
    if (theater.open) theater.close();
    afterTheaterClose();
  }

  theater.addEventListener('cancel', (e) => {   // Esc
    e.preventDefault();
    closeTheater();
  });
  theater.addEventListener('close', afterTheaterClose);

  window.addEventListener('popstate', () => {
    if (skipPop) { skipPop = false; return; }
    const id = location.hash.slice(1);
    if (id && byId(id)) {
      openTheater(id, false);
    } else if (theater.open) {
      historyDone = true;   // адрес уже сменился — трогать историю не нужно
      theater.close();
      document.documentElement.classList.remove('has-modal');
    }
  });

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = link.getAttribute('href').slice(1);
    if (id && byId(id)) {
      e.preventDefault();
      openTheater(id, true);
    }
  });

  /* ---------- коллаж ---------- */

  const collage = $('#collage');
  const mineGrid = $('#mineGrid');
  const tabsBox = $('#tabs');
  const search = $('#search');
  let tiles = [];
  let filter = 'all';

  const TABS = ['all', 'game', 'update', 'event', 'out'].map((id) => ({ id }));

  function matchTab(ev, tab, t) {
    if (tab === 'all') return true;
    if (tab === 'out') return ev.at <= t;
    return ev.kind === tab;
  }

  function renderTabs(t) {
    tabsBox.innerHTML = TABS.map((tab) => {
      const n = curated.filter((e) => matchTab(e, tab.id, t)).length;
      const on = tab.id === filter;
      return `<button class="tab" type="button" role="tab" id="tab-${tab.id}" aria-controls="collage" aria-selected="${on}" tabindex="${on ? 0 : -1}" data-tab="${tab.id}">${esc(T('tabs.' + tab.id))}<span class="tab-count">${n}</span></button>`;
    }).join('');
  }

  tabsBox.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    filter = b.dataset.tab;
    renderTabs(TM.now());
    renderCollage();
    $('#tab-' + filter).focus();
  });

  tabsBox.addEventListener('keydown', (e) => {
    const keys = { ArrowRight: 1, ArrowLeft: -1, Home: 'first', End: 'last' };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const i = TABS.findIndex((x) => x.id === filter);
    let n = keys[e.key] === 'first' ? 0 : keys[e.key] === 'last' ? TABS.length - 1 : (i + keys[e.key] + TABS.length) % TABS.length;
    filter = TABS[n].id;
    renderTabs(TM.now());
    renderCollage();
    $('#tab-' + filter).focus();
  });

  search.addEventListener('input', () => renderCollage());

  function dateLine(ev) {
    if (ev.tba) return T('tba.dateline');
    const d = new Date(ev.at);
    const midnight = ev.floating && d.getHours() === 0 && d.getMinutes() === 0;
    return `${TM.cap(TM.weekdayShort(ev.at))}, ${TM.longDate(ev.at)}${midnight ? '' : ', ' + TM.time(ev.at)}`;
  }

  function tileHTML(ev) {
    const tags = [`<span class="tag tag--${ev.kind}">${TM.KIND[ev.kind].label}</span>`];
    if (ev.tba) tags.push(`<span class="tag tag--est">${esc(T('tag.tba'))}</span>`);
    else if (ev.status === 'estimated') tags.push(`<span class="tag tag--est">${esc(T('tag.est'))}</span>`);
    if (ev.history.length) tags.push(`<span class="tag tag--moved">${esc(T('tag.moved'))}</span>`);
    const meta = [ev.studio, ev.platforms.join(', ')].filter(Boolean).map((m) => `<span>${esc(m)}</span>`).join('');
    return `
      <div class="stage tile-stage"></div>
      <p class="tile-tags">${tags.join('')}</p>
      <div class="tile-info">
        <h3 class="tile-title"><a class="tile-link" href="#${esc(ev.id)}">${esc(ev.title)}</a></h3>
        ${meta ? `<p class="tile-meta">${meta}</p>` : ''}
        <p class="tile-count" aria-hidden="true"><span class="tc-big"></span><span class="tc-unit"></span><span class="tc-hours"></span><span class="tc-hunit"></span><span class="tc-clock"></span></p>
        <p class="tile-date"><time datetime="${ev.tba ? ev.tba.year : new Date(ev.at).toISOString()}">${esc(dateLine(ev))}</time></p>
      </div>
      ${ev.kind === 'personal' ? `<button class="tile-remove" type="button" data-remove="${esc(ev.id)}" aria-label="${esc(T('tile.removeLabel', { title: ev.title }))}">${esc(T('tile.remove'))}</button>` : ''}`;
  }

  /* Примерный размер плитки на компьютере: по нему браузер выбирает размер арта */
  const TILE_BOX = { tall: [330, 590], wide: [670, 390], big: [670, 590] };

  function makeTile(ev, index) {
    const card = document.createElement('article');
    card.className = 'tile' + (ev.size ? ' tile--' + ev.size : '');
    card.dataset.id = ev.id;
    card.dataset.kind = ev.kind;
    card.style.setProperty('--i', index);
    S.applyPalette(card, ev);
    card.innerHTML = tileHTML(ev);
    const sizes = S.artSizes(ev, TILE_BOX[ev.size] || [330, 390], true);
    const mark = S.paint(card.querySelector('.tile-stage'), ev, { sizes, tile: true });
    mark.innerHTML = S.glyph(ev.glyph);   // при арте глиф скрыт; появится, если картинка не загрузится
    const tile = {
      ev,
      el: card,
      big: card.querySelector('.tc-big'),
      unit: card.querySelector('.tc-unit'),
      hours: card.querySelector('.tc-hours'),
      hunit: card.querySelector('.tc-hunit'),
      clock: card.querySelector('.tc-clock'),
      state: '',
      sig: ''
    };
    updateTile(tile, TM.now());
    return tile;
  }

  function updateTile(tile, t) {
    const ev = tile.ev;
    const ms = ev.at - t;
    let big = '', unit = '', hours = '', hunit = '', clock = '', state;
    if (ev.tba) {
      big = TM.windowText(ev.tba);
      state = 'tba';
    } else if (ms > 0) {
      const p = TM.parts(ms);
      if (p.d > 0) {
        // «31 день 6 часов»: часы мельче дней
        big = String(p.d);
        unit = TM.plural(p.d, TM.UNITS.d);
        hours = String(p.h);
        hunit = TM.plural(p.h, TM.UNITS.h);
        state = 'up';
      } else {
        big = `${TM.pad(p.h)}:${TM.pad(p.m)}:${TM.pad(p.s)}`;
        clock = T('tile.today');
        state = 'today';
      }
    } else {
      big = TM.KIND[ev.kind].done;
      clock = TM.relative(ms);
      state = 'out';
    }
    const sig = [big, unit, hours, hunit, clock].join('|');
    if (sig === tile.sig) return;
    tile.sig = sig;
    tile.big.textContent = big;
    tile.unit.textContent = unit;
    tile.hours.textContent = hours;
    tile.hunit.textContent = hunit;
    tile.clock.textContent = clock;
    if (state !== tile.state) {
      tile.state = state;
      tile.el.classList.toggle('is-out', state === 'out');
      tile.el.classList.toggle('is-today', state === 'today');
    }
  }

  function renderCollage() {
    const t = TM.now();
    const q = search.value.trim().toLowerCase();
    const list = order(curated, t).filter((ev) => {
      if (!matchTab(ev, filter, t)) return false;
      if (!q) return true;
      return [ev.title, ev.short, ev.studio, ev.platforms.join(' ')].join(' ').toLowerCase().includes(q);
    });
    tiles = tiles.filter((x) => x.ev.kind === 'personal');
    collage.textContent = '';
    if (!list.length) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.innerHTML = `<p>${esc(q ? T('empty.query', { q: search.value.trim() }) : T('empty.section'))}</p><button class="btn btn-ghost" type="button">${esc(T('empty.reset'))}</button>`;
      empty.querySelector('button').addEventListener('click', () => {
        search.value = '';
        filter = 'all';
        renderTabs(TM.now());
        renderCollage();
      });
      collage.appendChild(empty);
    }
    list.forEach((ev, i) => {
      const tile = makeTile(ev, i);
      tiles.push(tile);
      collage.appendChild(tile.el);
    });
    collage.setAttribute('aria-busy', 'false');
  }

  function renderMine() {
    tiles = tiles.filter((x) => x.ev.kind !== 'personal');
    mineGrid.querySelectorAll('.tile').forEach((n) => n.remove());
    const addBtn = $('#addTimerBtn');
    order(custom, TM.now()).forEach((ev, i) => {
      const tile = makeTile(ev, i);
      tiles.push(tile);
      mineGrid.insertBefore(tile.el, addBtn);
    });
  }

  /* ---------- календарь ---------- */

  const timeline = $('#timeline');

  /* Шкала календаря не линейная: каждый день с релизом получает своё место по всей ширине,
     длинные паузы сжаты, но остаются заметнее коротких (вес промежутка растёт как корень из числа дней).
     Релизы одного дня стоят на одной вертикали, даты между опорными днями — по пропорции. */
  const GAP_WEIGHT = 0.22;

  function timelineScale(start, end, events) {
    const dayOf = (ts) => { const d = new Date(ts); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
    const days = [...new Set(events.map((e) => dayOf(e.at)))].filter((d) => d > start && d < end).sort((a, b) => a - b);
    const anchors = [start].concat(days, [end]);
    const xs = [0];
    let total = 0;
    const steps = [];
    for (let i = 1; i < anchors.length; i++) {
      const gapDays = (anchors[i] - anchors[i - 1]) / TM.DAY;
      const w = 1 + GAP_WEIGHT * Math.sqrt(gapDays);
      steps.push(w);
      total += w;
    }
    steps.forEach((w) => xs.push(xs[xs.length - 1] + (w / total) * 100));
    return (ts) => {
      if (ts <= anchors[0]) return 0;
      for (let i = 1; i < anchors.length; i++) {
        if (ts <= anchors[i]) {
          const f = (ts - anchors[i - 1]) / (anchors[i] - anchors[i - 1]);
          return xs[i - 1] + f * (xs[i] - xs[i - 1]);
        }
      }
      return 100;
    };
  }

  function renderTimeline() {
    const t = TM.now();
    const up = order(all, t).filter((e) => e.at > t && !e.tba);
    const day0 = new Date(t);
    const start = new Date(day0.getFullYear(), day0.getMonth(), day0.getDate()).getTime();
    const lastAt = up.length ? up[up.length - 1].at : t + 30 * TM.DAY;
    const endRef = new Date(lastAt + 10 * TM.DAY);
    const end = new Date(endRef.getFullYear(), endRef.getMonth() + 1, 1).getTime();
    const pos = timelineScale(start, end, up);

    let html = '<div class="tl-track"><div class="tl-line"></div>';
    const d = new Date(start);
    for (let m = new Date(d.getFullYear(), d.getMonth() + 1, 1); m.getTime() < end; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
      const label = TM.cap(TM.monthShort(m.getTime())) + (m.getMonth() === 0 ? ' ' + m.getFullYear() : '');
      // --p — доля пути по шкале: по ней календарь проявляется слева направо
      const p = pos(m.getTime());
      html += `<span class="tl-month" style="left:${p.toFixed(3)}%;--p:${(p / 100).toFixed(3)}"><span>${label}</span></span>`;
    }
    html += `<span class="tl-today"><span>${esc(T('tl.today'))}</span></span>`;
    up.forEach((e) => {
      const p = pos(e.at);
      html += `<a class="tl-ev${e.kind === 'personal' ? ' tl-ev--mine' : ''}" href="#${esc(e.id)}" style="left:${p.toFixed(3)}%;--p:${(p / 100).toFixed(3)};--accent:${e.palette.accent}">` +
        `<span class="tl-stem"></span><span class="tl-label"><span class="tl-name">${esc(e.short)}</span>` +
        `<span class="tl-when">${esc(TM.shortDate(e.at))}${e.status === 'estimated' ? esc(T('tl.estimate')) : ''}</span></span></a>`;
    });
    html += '</div>';
    timeline.innerHTML = html;
    layoutTimeline();
  }

  function layoutTimeline() {
    const track = $('.tl-track', timeline);
    if (!track) return;
    const width = track.clientWidth;

    // подписи месяцев: если до соседней не хватает места, остаётся только засечка
    let lastEnd = -Infinity;
    [track.querySelector('.tl-today')].concat([...track.querySelectorAll('.tl-month')]).forEach((m) => {
      if (!m) return;
      const x = ((parseFloat(m.style.left) || 0) / 100) * width;
      const span = m.querySelector('span');
      const quiet = x < lastEnd;
      m.classList.toggle('is-quiet', quiet);
      if (!quiet) lastEnd = x + (span ? span.offsetWidth : 0) + 18;
    });

    // подписи релизов: самый нижний ряд, где подпись помещается справа от засечки, иначе слева;
    // так релизы одного дня встают по обе стороны одной вертикали, а ряды не громоздятся
    const rows = [];
    const free = (row, a, b) => rows[row].every(([s, e]) => b < s || a > e);
    const items = [...track.querySelectorAll('.tl-ev')].map((item) => ({
      item,
      x: (parseFloat(item.style.left) / 100) * width,
      w: item.querySelector('.tl-label').offsetWidth + 14
    }));
    items.forEach(({ item, x, w }, i) => {
      const canRight = x + w <= width;
      const canLeft = x - w >= 0;
      // подпись справа налезла бы на следующий релиз — сначала пробуем слева, чтобы ему осталось место
      const next = items[i + 1];
      const sides = next && next.x - x < w && canLeft ? ['left', 'right'] : ['right', 'left'];
      let place = null;
      for (let row = 0; row < rows.length && !place; row++) {
        for (const side of sides) {
          if (side === 'right' && canRight && free(row, x, x + w)) { place = { row, flip: false }; break; }
          if (side === 'left' && canLeft && free(row, x - w, x)) { place = { row, flip: true }; break; }
        }
      }
      if (!place) {
        rows.push([]);
        place = { row: rows.length - 1, flip: sides[0] === 'left' || !canRight };
      }
      rows[place.row].push(place.flip ? [x - w, x] : [x, x + w]);
      item.classList.toggle('is-flipped', place.flip);
      item.style.setProperty('--row', place.row);
    });
    track.style.setProperty('--rows', Math.max(1, rows.length));
  }


  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layoutTimeline, 150);
  });

  /* ---------- момент релиза ---------- */

  const seenOut = new Set();
  let splashTimer;

  function celebrate(ev) {
    const splash = $('#splash');
    $('#splashWord').textContent = TM.KIND[ev.kind].done;
    $('#splashTitle').textContent = ev.title;
    splash.classList.remove('is-on');
    void splash.offsetWidth;
    splash.classList.add('is-on');
    clearTimeout(splashTimer);
    splashTimer = setTimeout(() => splash.classList.remove('is-on'), 5200);
    toast(T('toast.released', { title: ev.title, done: TM.KIND[ev.kind].done.toLowerCase() }));
  }

  /* ---------- шапка и часы ---------- */

  const clockEl = $('#clock');
  const topbar = $('#topbar');

  function onScroll() {
    topbar.classList.toggle('is-solid', window.scrollY > 24);
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- тик ---------- */

  let ready = false;

  function tick() {
    const t = TM.now();
    clockEl.textContent = TM.clock(t);
    let crossed = false;
    all.forEach((ev) => {
      if (!ev.tba && ev.at <= t && !seenOut.has(ev.id)) {
        seenOut.add(ev.id);
        if (ready) {
          crossed = true;
          if (t - ev.at < 10 * TM.SEC) celebrate(ev);
        }
      }
    });
    if (crossed) {
      renderTabs(t);
      renderCollage();
      renderMine();
      renderTimeline();
      if (theaterScreen && theater.open) openTheater(theaterScreen.event.id, false);
    }
    refreshHero(false);
    hero.tick(t);
    if (theater.open && theaterScreen) theaterScreen.tick(t);
    tiles.forEach((tile) => updateTile(tile, t));
  }

  function loop() {
    tick();
    setTimeout(loop, 1000 - (Date.now() % 1000) + 12);
  }

  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

  /* ---------- подвал ---------- */

  function renderFooter(t) {
    const checked = window.TMINUS_CHECKED ? TM.longDate(TM.parseWhen(window.TMINUS_CHECKED)) : '';
    $('#footerChecked').textContent = checked ? T('footer.checked', { date: checked }) : T('footer.checkedDefault');
    const zn = TM.zoneName();
    $('#footerZone').textContent = T('footer.zone', { zone: (zn ? zn + ', ' : '') + TM.zoneLabel(t) });
  }

  /* ---------- смена языка: события пересобираются, всё написанное словами перерисовывается ---------- */

  I18N.onChange(() => {
    loadCurated();
    loadCustom();
    const t = TM.now();
    clockEl.textContent = TM.clock(t);
    renderFooter(t);
    renderTabs(t);
    renderCollage();
    renderMine();
    renderTimeline();
    refreshHero(true);
    if (theaterScreen && theater.open) openTheater(theaterScreen.event.id, false);
  });

  /* ---------- запуск ---------- */

  const DISPLAY = '"Fira Sans Extra Condensed"';
  const BOOT_FACES = [`900 1em ${DISPLAY}`, `700 1em ${DISPLAY}`, '400 1em Onest', '500 1em Onest', '600 1em Onest'];
  const LATER_FACES = [`800 1em ${DISPLAY}`, `600 1em ${DISPLAY}`, `italic 900 1em ${DISPLAY}`, '700 1em Onest'];

  function init() {
    loadCustom();
    const t = TM.now();
    all.forEach((ev) => { if (!ev.tba && ev.at <= t) seenOut.add(ev.id); });
    $('#clockZone').textContent = TM.zoneLabel(t);
    renderFooter(t);

    refreshHero(true);
    renderTabs(t);
    renderCollage();
    renderMine();
    renderTimeline();
    onScroll();

    const id = location.hash.slice(1);
    if (id && byId(id)) openTheater(id, false);

    ready = true;
    loop();

    // Кадр раскрывается, когда готовы шрифты первого экрана и арт главного экрана (но не дольше 2,2 с).
    // Шрифты запрашиваем явно: document.fonts.ready срабатывает раньше, если браузер их ещё не начал грузить.
    const reveal = () => document.body.classList.remove('is-loading');
    const waits = [];
    if (document.fonts && document.fonts.load) {
      BOOT_FACES.forEach((face) => waits.push(document.fonts.load(face).catch(() => {})));
    }
    const heroImg = hero.refs.stage.querySelector('.st-art img');
    if (heroImg && heroImg.decode) waits.push(heroImg.decode().catch(() => {}));
    Promise.race([Promise.all(waits), new Promise((r) => setTimeout(r, 2200))]).then(() => {
      layoutTimeline();
      requestAnimationFrame(() => requestAnimationFrame(reveal));
      setTimeout(reveal, 300);
      // остальные начертания — заранее, чтобы ниже по странице текст не подменялся при прокрутке
      if (document.fonts && document.fonts.load) LATER_FACES.forEach((face) => document.fonts.load(face).catch(() => {}));
    });
  }

  window.TMApp = {
    PRESETS,
    toast,
    get custom() { return customRaw; },
    addCustom(entry) {
      customRaw.push(entry);
      const ok = saveCustom();
      renderMine();
      renderTimeline();
      refreshHero(true);
      return ok;
    },
    removeCustom(id) {
      const idx = customRaw.findIndex((c) => c.id === id);
      if (idx === -1) return null;
      const [gone] = customRaw.splice(idx, 1);
      saveCustom();
      if (pinnedId() === id) TM.store.remove(KEY_PIN);
      renderMine();
      renderTimeline();
      refreshHero(true);
      return { entry: gone, index: idx };
    },
    restoreCustom(entry, index) {
      customRaw.splice(Math.min(index, customRaw.length), 0, entry);
      saveCustom();
      renderMine();
      renderTimeline();
      refreshHero(true);
    },
    reduceMotion
  };

  init();
})();
