/*
 * T-MINUS: главная тема игры (OST).
 *
 * Тема звучит на странице игры (полноэкранный таймер) и на главном экране — у той игры, что на нём стоит:
 * закреплённой, а если её нет — главного релиза.
 * Звук — файлы самого сайта (assets/ost), обычный <audio>: так музыка играет везде, и на iPhone тоже.
 * Управление своё и минимальное: кнопка «играть/пауза» и справа от неё значок звука (наведите — между ними
 * выдвинется громкость, нажмите — без звука). Где сайт не может менять громкость (iPhone, iPad) или её
 * негде показать (сенсорные экраны без наведения), значка нет: громкость там — кнопками устройства.
 *
 * Браузер не даёт сайту включить звук, пока посетитель ничего не нажал на странице. Поэтому при открытии
 * сайта кнопка темы мигает, а музыка начинается после первого нажатия где угодно на странице. Пауза, громкость и «без звука» запоминаются: после паузы темы молчат, пока музыку
 * не включат снова.
 */
(function () {
  'use strict';

  const TM = window.TM;
  const I18N = window.TMI18N;
  const T = I18N.t;

  const KEY = 'tminus.sound.v1';
  const BARS = 12;            // столбиков в ползунке громкости
  const FADE_IN = 1200;       // мс: тема нарастает…
  const FADE_OUT = 450;       // …и затихает при паузе и смене темы

  const ytUrl = (id) => 'https://www.youtube.com/watch?v=' + encodeURIComponent(id);

  /* ---------- настройки посетителя: включена ли музыка, громкость, «без звука» ---------- */

  const saved = TM.store.get(KEY, null);
  const prefs = {
    on: !(saved && saved.on === false),   // по умолчанию музыка включена
    volume: saved && typeof saved.volume === 'number' ? Math.min(1, Math.max(0, saved.volume)) : 0.5,
    muted: !!(saved && saved.muted)
  };
  const savePrefs = () => TM.store.set(KEY, prefs);

  /* iOS и iPadOS не дают сайтам менять громкость: audio.volume там всегда 1 */
  const fixedVolume = (() => {
    try {
      const a = document.createElement('audio');
      a.volume = 0.5;
      return a.volume !== 0.5;
    } catch (e) { return false; }
  })();
  /* Ползунок громкости выезжает при наведении — на сенсорных экранах его не показать */
  const hover = window.matchMedia('(hover: hover)');
  const hasVolume = () => !fixedVolume && hover.matches;

  /* Громкость, которая звучит на самом деле. Без значка звука — полная: её меняют кнопки устройства */
  const loud = () => (!hasVolume() ? 1 : prefs.muted ? 0 : prefs.volume);

  /* ---------- что должно звучать ---------- */

  let heroEv = null;   // игра на главном экране
  let pageEv;          // игра на открытой странице; undefined — страница закрыта
  const trackOf = (ev) => (ev && ev.ost && ev.ost.src ? ev.ost : null);
  const desiredEv = () => (pageEv !== undefined ? pageEv : heroEv);
  const desired = () => trackOf(desiredEv());

  /* Было ли на странице нажатие: без него браузер не включит звук */
  const UA = navigator.userActivation;
  let touched = false;
  let blocked = false;   // браузер отказал в звуке — ждём следующего нажатия
  const activated = () => !blocked && (UA ? UA.hasBeenActive : touched);

  /* ---------- плеер: один <audio> на весь сайт ---------- */

  // Один и тот же элемент: iOS разрешает звук элементу, который хоть раз включили нажатием,
  // и дальше темы в нём сменяются уже без нажатий
  const audio = new Audio();
  audio.preload = 'none';
  audio.loop = true;

  let loadedSrc = '';      // файл в плеере
  let wantPlay = false;    // плеер должен играть (или затихает перед сменой темы)
  let level = 0;           // нарастание и затухание, 0…1; громкость = (level × ползунок)²
  let fadeTimer = 0;
  let seekTo = 0;          // откуда продолжить тему, когда файл загрузится
  let state = 'off';       // off | wait | loading | playing | error — для темы, которая должна звучать
  let activeSrc = '';
  const failed = new Set();     // файлы, которые не загрузились
  const positions = {};         // где остановилась каждая тема: вернулись к игре — тема продолжается

  function applyVolume() {
    const v = level * loud();
    try { audio.volume = Math.min(1, Math.max(0, v * v)); } catch (e) { /* громкость не меняется */ }   // квадрат: слух воспринимает громкость не линейно
  }

  /* Плавно меняет level; done — когда дошли до цели. Новый вызов отменяет прошлый вместе с его done.
     Там, где громкость не меняется, плавности нет — всё сразу */
  function fade(target, ms, done) {
    clearInterval(fadeTimer);
    fadeTimer = 0;
    const from = level;
    if (!ms || fixedVolume || Math.abs(target - from) < 0.01) {
      level = target;
      applyVolume();
      if (done) done();
      return;
    }
    const t0 = Date.now();
    const span = ms * Math.abs(target - from);
    fadeTimer = setInterval(() => {
      const k = Math.min(1, (Date.now() - t0) / span);
      level = from + (target - from) * k;
      applyVolume();
      if (k < 1) return;
      clearInterval(fadeTimer);
      fadeTimer = 0;
      if (done) done();
    }, 40);
  }

  function remember() {
    if (loadedSrc && audio.currentTime > 0) positions[loadedSrc] = audio.currentTime;
  }

  const resumeAt = (src) => (positions[src] > 3 ? positions[src] : 0);

  /* Ставит в плеер другой файл — с того места, где эту тему оставили */
  function load(src) {
    remember();
    if (!audio.paused) audio.pause();
    loadedSrc = src;
    seekTo = resumeAt(src);
    audio.preload = 'auto';
    audio.src = src;
    if (seekTo) { try { audio.currentTime = seekTo; } catch (e) { /* перемотаем, когда файл загрузится */ } }
  }

  audio.addEventListener('loadedmetadata', () => {
    if (seekTo && Math.abs(audio.currentTime - seekTo) > 1 && seekTo < audio.duration) {
      try { audio.currentTime = seekTo; } catch (e) { /* играем с начала */ }
    }
    seekTo = 0;
  });

  function start() {
    wantPlay = true;
    state = 'loading';
    applyVolume();
    let p;
    try { p = audio.play(); } catch (e) { onPlayFail(e); return; }
    if (p && p.catch) p.catch(onPlayFail);
  }

  function onPlayFail(err) {
    if (!wantPlay) return;
    const name = err && err.name;
    if (name === 'AbortError') return;   // тему сменили или остановили раньше, чем она пошла
    wantPlay = false;
    if (name === 'NotAllowedError') {
      blocked = true;   // браузер ждёт нажатия на странице: кнопка мигает
    } else {
      failed.add(loadedSrc);
    }
    sync();
  }

  /* Остановить сразу, без затухания */
  function quiet() {
    wantPlay = false;
    fade(0, 0);
    remember();
    if (!audio.paused) audio.pause();
  }

  /* Затихнуть и остановиться */
  function halt() {
    if (!wantPlay) return;
    wantPlay = false;
    fade(0, FADE_OUT, () => {
      remember();
      if (!audio.paused) audio.pause();
    });
  }

  function play(track) {
    const src = track.src;
    if (loadedSrc !== src) {
      if (loadedSrc && wantPlay && !audio.paused && level > 0.01) {
        // другая тема: старая затихает, новая продолжается с того места, где её оставили
        state = 'loading';
        fade(0, FADE_OUT, () => { load(src); start(); });
        return;
      }
      load(src);
      start();
      return;
    }
    if (!audio.paused) {
      // уже играет (или затихала): возвращаем громкость
      wantPlay = true;
      if (audio.readyState >= 3) {
        state = 'playing';
        fade(1, FADE_IN);
      } else {
        state = 'loading';
      }
      return;
    }
    start();
  }

  /* Главное: сверяет, что должно звучать, с тем, что звучит */
  function sync() {
    const track = desired();
    activeSrc = track ? track.src : '';
    if (!track || !prefs.on) {
      halt();
      state = 'off';
    } else if (failed.has(track.src)) {
      halt();
      state = 'error';
    } else if (!activated()) {
      halt();
      state = 'wait';
    } else {
      play(track);
    }
    describe();
    render();
  }

  audio.addEventListener('playing', () => {
    if (!wantPlay || !activeSrc || loadedSrc !== activeSrc) return;   // старая тема перед сменой затихает дальше
    state = 'playing';
    fade(1, FADE_IN);
    render();
  });

  /* Сеть не успевает: тема снова «грузится» */
  audio.addEventListener('waiting', () => {
    if (!wantPlay || state !== 'playing') return;
    state = 'loading';
    render();
  });

  /* Остановили не мы: системный плеер, наушники, звонок — запоминаем как паузу */
  audio.addEventListener('pause', () => {
    if (!audio.paused || !wantPlay) return;   // паузу поставили мы, или тема уже снова играет
    wantPlay = false;
    prefs.on = false;
    savePrefs();
    fade(0, 0);
    state = 'off';
    render();
  });

  /* Включили не мы (системный плеер без Media Session): запоминаем как «играть» */
  audio.addEventListener('play', () => {
    if (wantPlay || audio.paused || fadeTimer) return;
    const track = desired();
    if (!track || track.src !== loadedSrc) { quiet(); return; }
    prefs.on = true;
    savePrefs();
    wantPlay = true;
    state = 'loading';
    render();
  });

  audio.addEventListener('error', () => {
    if (!loadedSrc || !audio.error) return;
    failed.add(loadedSrc);
    quiet();
    sync();
  });

  /* Экран блокировки и клавиши мультимедиа: название темы, игра, арт и «играть/пауза» */
  const MS = 'mediaSession' in navigator ? navigator.mediaSession : null;
  if (MS) {
    const on = (action, fn) => { try { MS.setActionHandler(action, fn); } catch (e) { /* не поддерживается */ } };
    const setOn = (v) => () => {
      prefs.on = v;
      savePrefs();
      if (v) blocked = false;
      sync();
    };
    on('play', setOn(true));
    on('pause', setOn(false));
    on('stop', setOn(false));
  }

  let described = '';
  function describe() {
    if (!MS || typeof window.MediaMetadata !== 'function') return;
    const ev = desiredEv();
    const track = trackOf(ev);
    const key = track ? ev.id + '|' + track.src : '';
    if (key === described) return;
    described = key;
    if (!track) return;
    const art = ev.art && (ev.art.small || ev.art.src);
    try {
      MS.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: ev.title,
        artwork: art ? [{ src: new URL(art, location.href).href, sizes: '1280x720', type: 'image/webp' }] : []
      });
    } catch (e) { /* без описания */ }
  }

  /* Первое нажатие на странице: тема, которая ждала разрешения, начинается */
  function onGesture(e) {
    if (!UA) touched = true;
    blocked = false;
    if (state !== 'wait' || !activated()) return;
    if (e.target instanceof Element && e.target.closest('.ost')) return;   // свои кнопки решают сами
    sync();
  }
  ['pointerdown', 'pointerup', 'keydown', 'touchend'].forEach((type) => {
    window.addEventListener(type, onGesture, { capture: true, passive: true });
  });

  /* Подключили мышь к планшету или отключили — значок звука появляется или пропадает, громкость следом */
  const onHover = () => { applyVolume(); controls.forEach(paintVolume); };
  if (hover.addEventListener) hover.addEventListener('change', onHover);
  else if (hover.addListener) hover.addListener(onHover);

  /* ---------- управление: «играть/пауза» и значок звука ---------- */

  const controls = new Map();   // контейнер → элементы управления

  const ICON_PLAY = '<svg class="ost-icon ost-i-play" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M6.5 4.2v11.6L16 10z"/></svg>';
  const ICON_PAUSE = '<svg class="ost-icon ost-i-pause" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M5.5 4.5h3v11h-3zM11.5 4.5h3v11h-3z"/></svg>';
  // тема не загрузилась: стрелка «открыть на YouTube»
  const ICON_OUT = '<svg class="ost-icon ost-i-out" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M7 13 14 6M8 6h6v6"/></svg>';
  // динамик: волны по громкости, крестик — без звука
  const ICON_SOUND = '<svg class="ost-icon ost-i-sound" viewBox="0 0 20 20" aria-hidden="true" focusable="false">' +
    '<path class="sp-body" d="M2.8 7.6h3L10 4.2v11.6l-4.2-3.4h-3z"/><path class="sp-w1" d="M12.8 7.7a3.3 3.3 0 0 1 0 4.6"/>' +
    '<path class="sp-w2" d="M15.1 5.4a6.6 6.6 0 0 1 0 9.2"/><path class="sp-x" d="m13.2 7.6 4.8 4.8m0-4.8-4.8 4.8"/></svg>';

  function build(box) {
    const bars = Array.from({ length: BARS }, (_, i) => `<i style="--i:${i}"></i>`).join('');
    box.classList.toggle('is-fixed', fixedVolume);
    box.style.setProperty('--n', BARS);
    box.innerHTML =
      '<button class="ost-play" type="button">' + ICON_PLAY + ICON_PAUSE + ICON_OUT + '</button>' +
      // значок звука справа от кнопки; громкость выдвигается между ними, столбики стоят на линии и отражаются под ней
      (fixedVolume ? '' :
        '<span class="ost-sound">' +
          `<button class="ost-mute" type="button" aria-pressed="false">${ICON_SOUND}</button>` +
          '<span class="ost-vol"><span class="ost-meter">' +
            `<span class="ost-bars" aria-hidden="true">${bars}</span>` +
            `<span class="ost-bars is-refl" aria-hidden="true">${bars}</span>` +
            '<input class="ost-range" type="range" min="0" max="100" step="1">' +
          '</span></span>' +
        '</span>');
    const c = {
      box,
      track: null,
      btn: box.querySelector('.ost-play'),
      mute: box.querySelector('.ost-mute'),
      range: box.querySelector('.ost-range')
    };
    c.btn.addEventListener('click', () => toggle(c));
    if (!c.mute) return c;
    c.mute.addEventListener('click', toggleMute);
    c.range.addEventListener('input', () => setVolume(c.range.value / 100, false));
    c.range.addEventListener('change', savePrefs);
    // стрелки — по 5 %, PageUp и PageDown — по 20 %
    c.range.addEventListener('keydown', (e) => {
      const step = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5, PageUp: 20, PageDown: -20 }[e.key];
      const now = Math.round(loud() * 100);
      let v;
      if (step) v = now + step;
      else if (e.key === 'Home') v = 0;
      else if (e.key === 'End') v = 100;
      else return;
      e.preventDefault();
      setVolume(Math.min(100, Math.max(0, v)) / 100, true);
    });
    return c;
  }

  function viewOf(c) {
    if (c.track.src === activeSrc) return state;
    return failed.has(c.track.src) ? 'error' : 'off';
  }

  /* Названия на экране нет: оно в подсказке кнопки и для экранных чтецов */
  function paint(c) {
    const view = viewOf(c);
    const name = `${c.track.artist} — ${c.track.title}`;
    const on = view === 'playing' || view === 'loading';
    const yt = !!c.track.youtube;
    c.box.dataset.state = view;
    c.box.classList.toggle('has-yt', yt);
    if (view === 'error') {
      c.btn.removeAttribute('aria-pressed');
      c.btn.setAttribute('aria-label', yt ? T('ost.youtube', { track: name }) : T('ost.label', { track: name }));
    } else {
      c.btn.setAttribute('aria-pressed', String(on));
      c.btn.setAttribute('aria-label', T('ost.label', { track: name }));
    }
    const hint = on ? 'ost.pause' : view === 'wait' ? 'ost.wait' : view === 'error' ? (yt ? 'ost.error' : 'ost.retry') : 'ost.play';
    c.btn.title = T(hint) + '\n' + name;
    if (c.mute) {
      c.mute.setAttribute('aria-label', T('ost.muteLabel'));
      c.range.setAttribute('aria-label', T('ost.volume'));
    }
    paintVolume(c);
  }

  function paintVolume(c) {
    const v = loud();
    const pct = Math.round(v * 100);
    c.box.style.setProperty('--v', v.toFixed(3));
    c.box.dataset.level = pct === 0 ? '0' : v < 0.5 ? '1' : '2';
    c.box.classList.toggle('is-quiet', pct === 0);
    if (!c.mute) return;
    const text = pct ? pct + '%' : T('ost.muted');
    if (Number(c.range.value) !== pct) c.range.value = pct;
    c.range.setAttribute('aria-valuetext', text);
    c.range.title = `${T('ost.volume')}: ${text}`;
    c.mute.setAttribute('aria-pressed', String(pct === 0));
    c.mute.title = T(pct === 0 ? 'ost.unmute' : 'ost.mute');
  }

  function render() {
    controls.forEach(paint);
  }

  /* Ползунок: громкость меняется сразу и снимает «без звука» */
  function setVolume(v, persist) {
    prefs.volume = Math.min(1, Math.max(0, v));
    prefs.muted = false;
    applyVolume();
    controls.forEach(paintVolume);
    if (persist) savePrefs();
  }

  /* Значок звука: без звука и обратно; если громкость была на нуле — возвращаем половину */
  function toggleMute() {
    if (loud() > 0) {
      prefs.muted = true;
    } else {
      prefs.muted = false;
      if (prefs.volume < 0.05) prefs.volume = 0.5;
    }
    applyVolume();
    controls.forEach(paintVolume);
    savePrefs();
  }

  function toggle(c) {
    const view = c.box.dataset.state;
    blocked = false;   // само нажатие на кнопку — разрешение на звук
    if (view === 'error') {
      if (c.track.youtube) {   // файл не загрузился — тему можно послушать на YouTube
        window.open(ytUrl(c.track.youtube), '_blank', 'noopener');
        return;
      }
      failed.delete(c.track.src);   // ссылки нет — пробуем ещё раз
      prefs.on = true;
    } else {
      prefs.on = !(view === 'playing' || view === 'loading');
    }
    savePrefs();
    sync();
  }

  /* Ставит управление темой события в контейнер; без темы контейнер скрыт */
  function mount(box, ev) {
    if (!box) return;
    const track = trackOf(ev);
    if (!track) {
      controls.delete(box);
      box.hidden = true;
      box.textContent = '';
      return;
    }
    let c = controls.get(box);
    if (!c) {
      c = build(box);
      controls.set(box, c);
    }
    c.track = track;
    // цвет игры для столбиков громкости: в шапке плеер стоит вне экрана игры и сам цвет не получает
    const accent = ev.palette && ev.palette.accent;
    if (accent) box.style.setProperty('--accent', accent);
    else box.style.removeProperty('--accent');
    box.hidden = false;
  }

  window.TMOst = {
    /* Главный экран: ev — игра на нём (закреплённая или главный релиз) */
    hero(box, ev) {
      heroEv = ev || null;
      mount(box, heroEv);
      sync();
    },
    /* Открыта страница игры */
    open(box, ev) {
      pageEv = ev || null;
      mount(box, pageEv);
      sync();
    },
    /* Страница игры закрыта: снова звучит тема главного экрана */
    close() {
      if (pageEv === undefined) return;
      pageEv = undefined;
      sync();
    },
    url: ytUrl
  };
})();
