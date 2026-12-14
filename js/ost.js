/*
 * T-MINUS: главная тема игры (OST).
 *
 * Тема звучит на странице игры (полноэкранный таймер), а если игра закреплена — и на главном экране.
 * Звук идёт из официальных загрузок на YouTube: плеер YouTube невидим, управление своё и минимальное —
 * кнопка «играть/пауза» и значок звука (наведите — появится громкость, нажмите — без звука).
 * API YouTube загружается только тогда, когда музыке пора играть.
 *
 * Браузер не даёт сайту включить звук, пока посетитель ничего не нажал на странице. Поэтому, если сайт
 * открыли сразу на закреплённой игре или по ссылке #игра, кнопка темы мигает, а музыка начинается после
 * первого нажатия. Пауза, громкость и «без звука» запоминаются: после паузы темы молчат, пока музыку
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
  const START_WAIT = 7000;    // мс: если звук так и не пошёл, кнопка ведёт на YouTube
  const API_WAIT = 12000;     // мс: столько ждём API и плеер YouTube
  const PS = { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3 };

  const ytUrl = (id) => 'https://www.youtube.com/watch?v=' + encodeURIComponent(id);

  /* ---------- настройки посетителя: включена ли музыка, громкость, «без звука» ---------- */

  const saved = TM.store.get(KEY, null);
  const prefs = {
    on: !(saved && saved.on === false),   // по умолчанию музыка включена
    volume: saved && typeof saved.volume === 'number' ? Math.min(1, Math.max(0, saved.volume)) : 0.5,
    muted: !!(saved && saved.muted)
  };
  const savePrefs = () => TM.store.set(KEY, prefs);
  const loud = () => (prefs.muted ? 0 : prefs.volume);   // громкость, которая звучит на самом деле

  /* iOS не даёт сайтам менять громкость — там у значка звука остаётся только «без звука» */
  const fixedVolume = (() => {
    try {
      const a = document.createElement('audio');
      a.volume = 0.5;
      return a.volume !== 0.5;
    } catch (e) { return false; }
  })();

  /* ---------- что должно звучать ---------- */

  let heroEv = null;   // закреплённая игра на главном экране
  let pageEv;          // игра на открытой странице; undefined — страница закрыта
  const trackOf = (ev) => (ev && ev.ost && ev.ost.youtube ? ev.ost : null);
  const desired = () => trackOf(pageEv !== undefined ? pageEv : heroEv);

  /* Было ли на странице нажатие: без него браузер не включит звук */
  const UA = navigator.userActivation;
  let touched = false;
  const activated = () => (UA ? UA.hasBeenActive : touched);

  /* ---------- плеер ---------- */

  let api = null;          // загрузка API YouTube (Promise)
  let player = null;
  let ready = false;
  let booting = false;
  let readyTimer = 0;
  let loadedId = '';       // видео в плеере
  let wantPlay = false;    // плеер попросили играть
  let pausing = false;     // плеер попросили остановиться: его «играю» до паузы не считается
  let level = 0;           // нарастание и затухание, 0…1; громкость = (level × ползунок)²
  let fadeTimer = 0;
  let pendingId = '';      // старая тема затихает, следом загрузится эта
  let expectTimer = 0;
  let state = 'off';       // off | wait | loading | playing | error — для темы, которая должна звучать
  let activeId = '';
  const failed = new Set();     // видео, которые здесь не играют: кнопка открывает их на YouTube
  const positions = {};         // где остановилась каждая тема: вернулись к игре — тема продолжается

  function loadApi() {
    if (api) return api;
    api = new Promise((resolve, reject) => {
      if (window.YT && window.YT.Player) { resolve(window.YT); return; }
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prev === 'function') prev();
        resolve(window.YT);
      };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.async = true;
      s.onerror = () => reject(new Error('YouTube API'));
      document.head.appendChild(s);
      setTimeout(() => reject(new Error('YouTube API timeout')), API_WAIT);
    });
    api.catch(() => { api = null; });   // следующая попытка загрузит API заново
    return api;
  }

  function boot(id) {
    if (booting) return;
    booting = true;
    loadApi().then((YT) => {
      // плеер должен существовать на странице, но его не видно: он под фоном страницы и прозрачный
      const host = document.createElement('div');
      host.className = 'ost-host';
      host.setAttribute('aria-hidden', 'true');
      host.inert = true;
      const slot = document.createElement('div');
      host.appendChild(slot);
      document.body.appendChild(host);
      const vars = { autoplay: 0, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3, playsinline: 1, rel: 0 };
      if (/^https?:$/.test(location.protocol)) vars.origin = location.origin;
      const start = Math.floor(resumeAt(id));
      if (start) vars.start = start;
      loadedId = id;
      player = new YT.Player(slot, {
        host: 'https://www.youtube-nocookie.com',
        width: 200,
        height: 200,
        videoId: id,
        playerVars: vars,
        events: {
          onReady() {
            clearTimeout(readyTimer);
            ready = true;
            const frame = player.getIframe();
            frame.tabIndex = -1;
            frame.title = 'YouTube';
            level = 0;
            applyVolume();
            sync();
          },
          onStateChange: (e) => onState(e.data),
          onError: () => onError()
        }
      });
      readyTimer = setTimeout(() => { if (!ready) giveUp(); }, API_WAIT);
    }).catch(giveUp);
  }

  /* API или плеер не загрузились (нет интернета, YouTube недоступен) */
  function giveUp() {
    clearTimeout(readyTimer);
    clearTimeout(expectTimer);
    if (player && player.destroy) { try { player.destroy(); } catch (e) { /* уже нет */ } }
    document.querySelectorAll('.ost-host').forEach((n) => n.remove());
    player = null;
    ready = false;
    booting = false;
    loadedId = '';
    wantPlay = false;
    if (activeId) failed.add(activeId);
    sync();
  }

  function applyVolume() {
    if (!player || !ready) return;
    const v = level * loud();
    player.setVolume(Math.round(100 * v * v));   // квадрат: слух воспринимает громкость не линейно
  }

  /* Плавно меняет level; done — когда дошли до цели. Новый вызов отменяет прошлый вместе с его done */
  function fade(target, ms, done) {
    clearInterval(fadeTimer);
    fadeTimer = 0;
    pendingId = '';   // смена темы, которая ждала затухания, отменена
    const from = level;
    if (!ms || Math.abs(target - from) < 0.01) {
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
    if (!player || !ready || !loadedId || !player.getCurrentTime) return;
    const t = player.getCurrentTime();
    if (t > 0) positions[loadedId] = t;
  }

  const resumeAt = (id) => (positions[id] > 3 ? positions[id] : 0);

  /* Звук должен пойти: если не пошёл — тема здесь не играет, кнопка поведёт на YouTube */
  function expect() {
    clearTimeout(expectTimer);
    let waits = 0;
    const check = () => {
      if (!wantPlay || state === 'playing') return;
      // медленная сеть: плеер ещё грузит — подождём
      if (player && player.getPlayerState && player.getPlayerState() === PS.BUFFERING && ++waits < 3) {
        expectTimer = setTimeout(check, START_WAIT);
        return;
      }
      failed.add(loadedId);
      quiet();
      sync();
    };
    expectTimer = setTimeout(check, START_WAIT);
  }

  /* Остановить сразу, без затухания */
  function quiet() {
    wantPlay = false;
    fade(0, 0);
    if (player && ready) {
      pausing = true;
      player.pauseVideo();
    }
  }

  /* Затихнуть и остановиться */
  function halt() {
    clearTimeout(expectTimer);
    if (!wantPlay) return;
    wantPlay = false;
    if (!player || !ready) return;
    remember();
    fade(0, FADE_OUT, () => {
      pausing = true;
      player.pauseVideo();
    });
  }

  function play(track) {
    const id = track.youtube;
    state = 'loading';
    if (!player) { boot(id); return; }
    if (!ready) return;   // onReady вызовет sync()
    if (loadedId !== id) {
      // другая тема: старая затихает, новая продолжается с того места, где её оставили
      remember();
      wantPlay = true;
      fade(0, FADE_OUT, () => {
        pendingId = '';
        loadedId = id;
        pausing = false;
        player.unMute();
        player.loadVideoById({ videoId: id, startSeconds: resumeAt(id) });
        expect();
      });
      if (fadeTimer) pendingId = id;   // затухание идёт: «играю» от старой темы до смены не считается
      return;
    }
    wantPlay = true;
    if (player.getPlayerState() === PS.PLAYING && !pausing) {
      state = 'playing';
      fade(1, FADE_IN);
      return;
    }
    pausing = false;
    player.unMute();
    player.playVideo();
    expect();
  }

  /* Главное: сверяет, что должно звучать, с тем, что звучит */
  function sync() {
    const track = desired();
    activeId = track ? track.youtube : '';
    if (!track || !prefs.on) {
      halt();
      state = 'off';
    } else if (failed.has(track.youtube)) {
      halt();
      state = 'error';
    } else if (!activated()) {
      halt();
      state = 'wait';
    } else {
      play(track);
    }
    render();
  }

  function onState(code) {
    if (code === PS.PLAYING) {
      if (pausing || pendingId) return;
      clearTimeout(expectTimer);
      const track = desired();
      if (!prefs.on || !track || track.youtube !== loadedId) { quiet(); return; }
      wantPlay = true;
      state = 'playing';
      fade(1, FADE_IN);
      render();
    } else if (code === PS.ENDED) {
      positions[loadedId] = 0;
      if (wantPlay) {   // по кругу
        player.seekTo(0, true);
        player.playVideo();
      }
    } else if (code === PS.PAUSED) {
      if (pausing) { pausing = false; return; }
      if (wantPlay && state === 'playing') {
        // остановили не мы: клавишей паузы на клавиатуре или в системном плеере — запоминаем как паузу
        wantPlay = false;
        prefs.on = false;
        savePrefs();
        fade(0, 0);
        state = 'off';
        render();
      }
    }
  }

  function onError() {
    clearTimeout(expectTimer);
    failed.add(loadedId);
    quiet();
    sync();
  }

  /* Первое нажатие на странице: тема, которая ждала разрешения, начинается */
  function onGesture(e) {
    if (!UA) touched = true;
    if (state !== 'wait' || !activated()) return;
    if (e.target instanceof Element && e.target.closest('.ost')) return;   // свои кнопки решают сами
    sync();
  }
  ['pointerdown', 'pointerup', 'keydown', 'touchend'].forEach((type) => {
    window.addEventListener(type, onGesture, { capture: true, passive: true });
  });

  /* ---------- управление: «играть/пауза» и значок звука ---------- */

  const controls = new Map();   // контейнер → элементы управления

  const ICON_PLAY = '<svg class="ost-icon ost-i-play" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M6.5 4.2v11.6L16 10z"/></svg>';
  const ICON_PAUSE = '<svg class="ost-icon ost-i-pause" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M5.5 4.5h3v11h-3zM11.5 4.5h3v11h-3z"/></svg>';
  // тема здесь не играет: стрелка «открыть на YouTube»
  const ICON_OUT = '<svg class="ost-icon ost-i-out" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M7 13 14 6M8 6h6v6"/></svg>';
  // динамик: волны по громкости, крестик — без звука
  const ICON_SOUND = '<svg class="ost-icon ost-i-sound" viewBox="0 0 20 20" aria-hidden="true" focusable="false">' +
    '<path class="sp-body" d="M2.8 7.6h3L10 4.2v11.6l-4.2-3.4h-3z"/><path class="sp-w1" d="M12.8 7.7a3.3 3.3 0 0 1 0 4.6"/>' +
    '<path class="sp-w2" d="M15.1 5.4a6.6 6.6 0 0 1 0 9.2"/><path class="sp-x" d="m13.2 7.6 4.8 4.8m0-4.8-4.8 4.8"/></svg>';

  function build(box) {
    const bars = Array.from({ length: BARS }, (_, i) => `<i style="--i:${i}"></i>`).join('');
    const eq = '<i></i><i></i><i></i><i></i>';
    box.classList.toggle('is-fixed', fixedVolume);
    box.style.setProperty('--n', BARS);
    box.innerHTML =
      '<span class="ost-sound">' +
        `<button class="ost-mute" type="button" aria-pressed="false">${ICON_SOUND}</button>` +
        // громкость выезжает слева от значка; столбики стоят на линии и отражаются под ней
        '<span class="ost-vol"><span class="ost-meter">' +
          `<span class="ost-bars" aria-hidden="true">${bars}</span>` +
          `<span class="ost-bars is-refl" aria-hidden="true">${bars}</span>` +
          '<input class="ost-range" type="range" min="0" max="100" step="1">' +
        '</span></span>' +
      '</span>' +
      '<button class="ost-play" type="button">' + ICON_PLAY + ICON_PAUSE + ICON_OUT +
        `<span class="ost-eq" aria-hidden="true"><span class="ost-eq-row">${eq}</span><span class="ost-eq-row is-refl">${eq}</span></span>` +
      '</button>';
    const c = {
      box,
      track: null,
      btn: box.querySelector('.ost-play'),
      mute: box.querySelector('.ost-mute'),
      range: box.querySelector('.ost-range')
    };
    c.btn.addEventListener('click', () => toggle(c));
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
    if (c.track.youtube === activeId) return state;
    return failed.has(c.track.youtube) ? 'error' : 'off';
  }

  /* Названия на экране нет: оно в подсказке кнопки и для экранных чтецов */
  function paint(c) {
    const view = viewOf(c);
    const name = `${c.track.artist} — ${c.track.title}`;
    const on = view === 'playing' || view === 'loading';
    c.box.dataset.state = view;
    if (view === 'error') {
      c.btn.removeAttribute('aria-pressed');
      c.btn.setAttribute('aria-label', T('ost.youtube', { track: name }));
    } else {
      c.btn.setAttribute('aria-pressed', String(on));
      c.btn.setAttribute('aria-label', T('ost.label', { track: name }));
    }
    c.btn.title = T(on ? 'ost.pause' : view === 'wait' ? 'ost.wait' : view === 'error' ? 'ost.error' : 'ost.play') + '\n' + name;
    c.mute.setAttribute('aria-label', T('ost.muteLabel'));
    c.range.setAttribute('aria-label', T('ost.volume'));
    paintVolume(c);
  }

  function paintVolume(c) {
    const v = loud();
    const pct = Math.round(v * 100);
    const text = pct ? pct + '%' : T('ost.muted');
    c.box.style.setProperty('--v', v.toFixed(3));
    c.box.dataset.level = pct === 0 ? '0' : v < 0.5 ? '1' : '2';
    c.box.classList.toggle('is-quiet', pct === 0);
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
    if (view === 'error') {   // здесь тема не играет — слушать её можно на YouTube
      window.open(ytUrl(c.track.youtube), '_blank', 'noopener');
      return;
    }
    prefs.on = !(view === 'playing' || view === 'loading');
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
    box.hidden = false;
  }

  window.TMOst = {
    /* Главный экран: ev — закреплённая игра или null */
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
    /* Страница игры закрыта: снова звучит закреплённая игра, если она есть */
    close() {
      if (pageEv === undefined) return;
      pageEv = undefined;
      sync();
    },
    url: ytUrl
  };
})();
