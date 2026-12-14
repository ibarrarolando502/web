/*
 * Сцена: небо, солнце, силуэты, вода и цифры, стоящие на горизонте.
 * Используется главным экраном, полноэкранным таймером и плитками.
 */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const TM = window.TM;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function applyPalette(el, ev) {
    const p = ev.palette;
    el.style.setProperty('--sky-1', p.sky[0]);
    el.style.setProperty('--sky-2', p.sky[1]);
    el.style.setProperty('--sky-3', p.sky[2]);
    el.style.setProperty('--sun', p.sun);
    el.style.setProperty('--sil', p.sil);
    el.style.setProperty('--accent', p.accent);
  }

  /* ---------- фон сцены: официальный арт или нарисованный пейзаж ---------- */

  const ART_RATIO = 16 / 9;
  const failedArt = new Set();   // картинки, которые не загрузились: дальше сразу рисуем пейзаж

  /* Какой арт показывать: у плитки может быть своя картинка (art.tile), например вертикальная вырезка */
  function artOf(ev, tile) {
    const a = ev.art || {};
    return tile && a.tile ? a.tile : a;
  }

  /* Ширина, в которой картинка реально видна при object-fit: cover — по ней браузер выбирает файл */
  function artSizes(ev, box, tile) {
    const ratio = artOf(ev, tile).ratio || ART_RATIO;
    return Math.round(Math.max(box[0], box[1] * ratio)) + 'px';
  }

  /* 1280, 2560 и 3840 px: обычный экран возьмёт средний файл, плотный (ретина, 4K) — большой */
  function artImg(a, opts) {
    let attrs = `src="${esc(a.src)}" alt="" decoding="async"`;
    const set = [];
    if (a.small) set.push(`${esc(a.small)} 1280w`);
    set.push(`${esc(a.src)} ${a.w || 2560}w`);
    if (a.xl) set.push(`${esc(a.xl)} 3840w`);
    if (set.length > 1) attrs += ` srcset="${set.join(', ')}" sizes="${opts.sizes || '100vw'}"`;
    attrs += opts.eager ? ' fetchpriority="high"' : ' loading="lazy"';
    return `<img ${attrs}>`;
  }

  function paintScene(stage, ev) {
    const art = window.TMINUS_SCENES.build(ev.scene, String(ev.seed || ev.id));
    stage.dataset.scene = ev.scene;
    stage.style.setProperty('--sun-x', art.sun.x);
    stage.style.setProperty('--sun-y', art.sun.y);
    stage.style.setProperty('--sun-r', art.sun.r);
    stage.insertAdjacentHTML('afterbegin',
      '<div class="st-sky"></div>' + art.sky +
      '<div class="st-sun"></div>' +
      '<div class="st-far">' + art.far + '</div>' +
      '<div class="st-water"><div class="st-far-reflect">' + art.far + '</div><div class="st-glitter"></div></div>' +
      '<div class="st-front">' + art.front + '</div>' +
      '<div class="st-near">' + art.nearL + art.nearR + '</div>');
  }

  function paintArt(stage, ev, opts) {
    const art = artOf(ev, opts.tile);
    stage.dataset.art = '';
    if (art.pos) stage.style.setProperty('--art-pos', art.pos);
    const img = artImg(art, opts);
    stage.insertAdjacentHTML('afterbegin',
      `<div class="st-art">${img}</div>` +
      (opts.reflect ? `<div class="st-art-reflect">${img}</div>` : ''));
    stage.querySelectorAll('.st-art img, .st-art-reflect img').forEach((node) => {
      const ready = () => node.classList.add('is-ready');
      node.addEventListener('load', ready, { once: true });
      node.addEventListener('error', () => {
        if (!stage.hasAttribute('data-art')) return;
        failedArt.add(art.src);
        toScene(stage, ev);
      }, { once: true });
      if (node.complete && node.naturalWidth) ready();
    });
  }

  /* Картинка не загрузилась: меняем фон на пейзаж, цифры и глиф остаются на месте */
  function toScene(stage, ev) {
    stage.querySelectorAll('.st-art, .st-art-reflect').forEach((n) => n.remove());
    stage.removeAttribute('data-art');
    stage.style.removeProperty('--art-pos');
    paintScene(stage, ev);
  }

  /* Рисует фон в элементе и возвращает слот для цифр/глифа.
     opts: sizes — для выбора файла, reflect — отражение арта в воде, eager — грузить сразу */
  function paint(stage, ev, opts) {
    opts = opts || {};
    applyPalette(stage, ev);
    stage.removeAttribute('data-art');
    stage.removeAttribute('data-scene');
    stage.style.removeProperty('--art-pos');
    stage.innerHTML = '<div class="st-mark"></div><div class="st-shade"></div>';
    const art = artOf(ev, opts.tile);
    if (art.src && !failedArt.has(art.src)) paintArt(stage, ev, opts);
    else paintScene(stage, ev);
    return stage.querySelector('.st-mark');
  }

  /* Глиф для плитки: большие буквы на горизонте и их отражение */
  function glyph(text) {
    const len = Array.from(text).length;
    const size = len <= 1 ? 300 : len === 2 ? 270 : len === 3 ? 215 : 165;
    const t = `<text class="gl" x="300" y="200" text-anchor="middle" font-size="${size}">${esc(text)}</text>`;
    return `<svg class="st-glyph" viewBox="0 0 600 400" aria-hidden="true" focusable="false"><g>${t}</g><g class="refl" transform="translate(0 400) scale(1 -1)">${t}</g></svg>`;
  }

  /* ---------- цифры на горизонте ---------- */

  const CELL = 122;   // ширина ячейки под самую широкую цифру Fira Sans Extra Condensed
  const GAP = 64;
  const BASE = 250;   // линия горизонта в координатах SVG
  const PAD = 16;
  let uid = 0;

  function el(name, attrs, text) {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }

  function Digits(mark) {
    const id = 'hz' + (++uid);
    let svg = null;
    let mode = '';
    let dayLen = 0;
    let cells = [];      // [{x, main: g, refl: g}]
    let labels = [];
    let word = null;
    let lastLabels = [];

    function frame(width) {
      mark.textContent = '';
      svg = el('svg', { viewBox: `0 0 ${width} ${BASE * 2}`, class: 'st-digits', 'aria-hidden': 'true', focusable: 'false' });
      svg.style.aspectRatio = `${width} / ${BASE * 2}`;
      const defs = el('defs', {});
      const clip = el('clipPath', { id, clipPathUnits: 'userSpaceOnUse' });
      clip.appendChild(el('rect', { x: -50, y: -400, width: width + 100, height: BASE + 400 }));
      defs.appendChild(clip);
      svg.appendChild(defs);
      const main = el('g', { 'clip-path': `url(#${id})` });
      const refl = el('g', { class: 'refl', transform: `translate(0 ${BASE * 2}) scale(1 -1)` });
      const reflInner = el('g', { 'clip-path': `url(#${id})` });
      refl.appendChild(reflInner);
      const labelLayer = el('g', { class: 'dl-layer' });
      svg.appendChild(refl);
      svg.appendChild(main);
      svg.appendChild(labelLayer);
      mark.appendChild(svg);
      return { main, reflInner, labelLayer };
    }

    function layoutDigits(len) {
      dayLen = len;
      mode = 'digits';
      const groups = [len, 2, 2, 2];
      const width = (len + 6) * CELL + 3 * GAP + PAD * 2;
      const { main, reflInner, labelLayer } = frame(width);
      cells = [];
      labels = [];
      lastLabels = [];
      let x = PAD;
      groups.forEach((n) => {
        const start = x;
        const first = cells.length;
        for (let i = 0; i < n; i++) {
          const cx = x + CELL / 2;
          // --i — номер ячейки: при первой загрузке цифры по очереди поднимаются из-за горизонта
          const order = `--i: ${cells.length}`;
          const a = el('g', { class: 'dc', style: order });
          const b = el('g', { class: 'dc', style: order });
          main.appendChild(a);
          reflInner.appendChild(b);
          cells.push({ x: cx, main: a, refl: b, value: '' });
          x += CELL;
        }
        // подпись появляется вместе со своими цифрами: её --i — середина группы
        const label = el('text', { class: 'dl', x: (start + x) / 2, y: 28, 'text-anchor': 'middle', style: `--i: ${first + (n - 1) / 2}` });
        labelLayer.appendChild(label);
        labels.push(label);
        x += GAP;
      });
    }

    function layoutWord(text) {
      mode = 'word';
      const width = Math.max(900, Array.from(text).length * 150);
      const { main, reflInner, labelLayer } = frame(width);
      cells = [];
      labels = [el('text', { class: 'dl', x: width / 2, y: 28, 'text-anchor': 'middle' })];
      labelLayer.appendChild(labels[0]);
      lastLabels = [];
      word = text;
      // слово — одна ячейка: при первой загрузке поднимается из-за горизонта вместе с подписью, как цифры
      [main, reflInner].forEach((g) => {
        const cell = el('g', { class: 'dc' });
        cell.appendChild(el('text', { class: 'dg dg-word', x: width / 2, y: BASE, 'text-anchor': 'middle' }, text));
        g.appendChild(cell);
      });
    }

    function setCell(cell, ch, animate) {
      if (cell.value === ch) return;
      cell.value = ch;
      [cell.main, cell.refl].forEach((g) => {
        g.querySelectorAll('.dg-out').forEach((n) => n.remove());
        const cur = g.lastElementChild;
        const t = el('text', { class: animate && cur ? 'dg dg-in' : 'dg', x: cell.x, y: BASE, 'text-anchor': 'middle' }, ch);
        if (cur) {
          if (animate) {
            cur.setAttribute('class', 'dg dg-out');
            setTimeout(() => cur.remove(), 420);
          } else {
            cur.remove();
          }
        }
        g.appendChild(t);
      });
    }

    function setLabels(texts) {
      texts.forEach((t, i) => {
        if (lastLabels[i] !== t && labels[i]) {
          labels[i].textContent = t;
          lastLabels[i] = t;
        }
      });
    }

    return {
      update(ms, ev, opts) {
        const animate = !(opts && opts.instant) && !reduceMotion.matches && !document.hidden;
        if (ev.tba) {
          // точной даты нет: на горизонте стоит год (или месяц и год), отсчёта нет
          const text = TM.windowText(ev.tba).toUpperCase();
          if (mode !== 'word' || word !== text) layoutWord(text);
          setLabels([window.TMI18N.t('tba.label')]);
          return;
        }
        if (ms > 0) {
          const p = TM.parts(ms);
          const len = Math.max(2, String(p.d).length);
          if (mode !== 'digits' || len !== dayLen) layoutDigits(len);
          const str = String(p.d).padStart(len, '0') + TM.pad(p.h) + TM.pad(p.m) + TM.pad(p.s);
          for (let i = 0; i < cells.length; i++) setCell(cells[i], str[i], animate);
          setLabels([
            TM.plural(p.d, TM.UNITS.d),
            TM.plural(p.h, TM.UNITS.h),
            TM.plural(p.m, TM.UNITS.m),
            TM.plural(p.s, TM.UNITS.s)
          ]);
        } else {
          const text = TM.KIND[ev.kind].done.toUpperCase();
          if (mode !== 'word' || word !== text) layoutWord(text);
          setLabels([TM.cap(TM.relative(ms))]);
        }
      },
      get svg() { return svg; }
    };
  }

  /* ---------- экран события (главный и полноэкранный) ---------- */

  function Screen(container, options) {
    const tpl = document.getElementById('tplScreen');
    const root = tpl.content.firstElementChild.cloneNode(true);
    const refs = {};
    root.querySelectorAll('[data-ref]').forEach((n) => { refs[n.dataset.ref] = n; });
    if (options.headingLevel && options.headingLevel !== 1) {
      const h = document.createElement('h' + options.headingLevel);
      h.className = refs.title.className;
      h.id = options.titleId || '';
      refs.title.replaceWith(h);
      refs.title = h;
    } else if (options.titleId) {
      refs.title.id = options.titleId;
    }
    container.appendChild(root);

    let ev = null;
    let digits = null;

    function show(event, ctx) {
      ev = event;
      root.dataset.kind = ev.kind;
      root.dataset.status = ev.status;
      applyPalette(root, ev);
      refs.kicker.textContent = (ctx && ctx.kicker) || '';
      refs.kicker.hidden = !refs.kicker.textContent;
      refs.title.textContent = ev.title;
      const sub = [ev.studio, ev.platforms.join(', ')].filter(Boolean);
      refs.sub.innerHTML = sub.map((s) => `<span>${esc(s)}</span>`).join('');

      const zone = TM.zoneLabel(ev.at);
      const notes = [];
      const own = (ev.timeNote || '').replace(/\.$/, '');
      const T = window.TMI18N.t;
      if (ev.tba) {
        refs.date.dateTime = String(ev.tba.year);
        refs.date.textContent = T('tba.when', { window: TM.windowText(ev.tba) });
      } else {
        refs.date.dateTime = new Date(ev.at).toISOString();
        refs.date.textContent = `${TM.cap(TM.weekday(ev.at))}, ${TM.longDate(ev.at)}, ${TM.time(ev.at)}`;
      }
      if (ev.tba) {
        notes.push(T('tba.note'));
        if (own) notes.push(own + '.');
      } else if (ev.floating) {
        notes.push(`${own || T('note.ownTz')} (${zone}).`);
      } else {
        notes.push(T('note.local', { time: TM.time(ev.at), zone }));
        if (own) notes.push(own + '.');
      }
      if (ev.status === 'estimated') notes.push(T('note.estimate'));
      refs.note.textContent = notes.join(' ');

      // арт занимает всю ширину экрана и примерно половину высоты
      const sizes = artSizes(ev, [window.innerWidth, window.innerHeight * 0.5]);
      const mark = paint(refs.stage, ev, { reflect: true, eager: true, sizes });
      digits = Digits(mark);
      if (options.renderActions) options.renderActions(refs.actions, ev);
      tick(TM.now(), { instant: true });
    }

    function tick(t, opts) {
      if (!ev) return;
      digits.update(ev.at - t, ev, opts);
    }

    return { root, refs, show, tick, get event() { return ev; } };
  }

  window.TMStage = { paint, glyph, Digits, Screen, applyPalette, artSizes, esc };
})();
