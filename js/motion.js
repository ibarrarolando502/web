/*
 * Плавная прокрутка колесом и появление разделов при прокрутке.
 * Если в системе включено «уменьшить движение», не включается ничего:
 * прокрутка остаётся обычной, всё видно сразу.
 */
(function () {
  'use strict';

  const root = document.documentElement;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  /* ---------- плавная прокрутка колесом ---------- */

  // только мышь и тачпад: на телефонах своя инерция, её не трогаем
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let target = window.scrollY;   // куда едем
    let current = target;          // где мы сейчас (дробное)
    let frame = 0;
    let last = 0;

    const maxScroll = () => Math.max(0, root.scrollHeight - window.innerHeight);
    const jump = (y) => window.scrollTo({ top: y, left: window.scrollX, behavior: 'instant' });

    function step(now) {
      const dt = Math.min(64, now - last);
      last = now;
      target = Math.min(target, maxScroll());
      // догоняем цель с затуханием: быстро в начале, мягко в конце, одинаково при любой частоте кадров
      current += (target - current) * (1 - Math.exp(-0.0077 * dt));
      if (Math.abs(target - current) < 0.5) current = target;
      jump(current);
      frame = current === target ? 0 : requestAnimationFrame(step);
    }

    function stop() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      target = current = window.scrollY;
    }

    // внутренний блок, который сам прокручивается в эту сторону, колесо забирает себе
    function scrollsInside(el, dy) {
      for (; el && el !== document.body && el !== root; el = el.parentElement) {
        if (el.scrollHeight <= el.clientHeight + 1) continue;
        if (!/(auto|scroll)/.test(getComputedStyle(el).overflowY)) continue;
        if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
      }
      return false;
    }

    window.addEventListener('wheel', (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.shiftKey) return;     // масштаб и горизонтальная прокрутка
      if (root.classList.contains('has-modal')) return;              // открыт полноэкранный таймер или форма
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;           // жест вбок — календарю
      if (e.target instanceof Element && scrollsInside(e.target, e.deltaY)) return;
      e.preventDefault();
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 40;                               // строки
      else if (e.deltaMode === 2) dy *= window.innerHeight;          // страницы
      if (!frame) {
        target = current = window.scrollY;
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
      target = Math.max(0, Math.min(maxScroll(), target + dy));
    }, { passive: false });

    // страницу прокрутили иначе (клавиши, ползунок, ссылка) — уступаем
    window.addEventListener('scroll', () => {
      if (!frame) target = current = window.scrollY;
      else if (Math.abs(window.scrollY - Math.round(current)) > 3) stop();
    }, { passive: true });
    window.addEventListener('mousedown', stop, { passive: true });
    window.addEventListener('keydown', (e) => {
      if (/^(Arrow|Page|Home|End)/.test(e.key) || e.key === ' ') stop();
    });
  }

  /* ---------- появление при прокрутке ---------- */

  if (!('IntersectionObserver' in window)) return;
  root.classList.add('has-reveal');

  // сколько длится каждый вид появления: после него служебные классы снимаются
  const DURATION = { 'rv-rise': 1100, 'rv-fade': 1200, 'rv-tile': 1900, 'rv-timeline': 2600 };

  // за видимостью следим по «спусковому» элементу: скрытый обрезкой заголовок браузер
  // считает невидимым, поэтому заголовок запускается от своего блока раздела
  const targets = new Map();   // спусковой элемент → что показать
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      (targets.get(entry.target) || []).forEach(reveal);
      targets.delete(entry.target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.06 });

  function reveal(el) {
    const kind = el.dataset.rv;
    el.classList.add('is-in');
    const delay = parseFloat(el.style.getPropertyValue('--rv-d')) * 1000 || 0;
    setTimeout(() => {
      el.classList.remove(kind, 'is-in');
      el.style.removeProperty('--rv-d');
      delete el.dataset.rv;
    }, DURATION[kind] + delay);
  }

  function watch(el, kind, opts) {
    if (!el || el.dataset.rv) return;
    opts = opts || {};
    el.dataset.rv = kind;
    el.classList.add(kind);
    if (opts.delay) el.style.setProperty('--rv-d', opts.delay.toFixed(2) + 's');
    const trigger = opts.trigger || el;
    if (!targets.has(trigger)) {
      targets.set(trigger, []);
      io.observe(trigger);
    }
    targets.get(trigger).push(el);
  }

  // заголовки поднимаются из-за линии, подписи и фильтры проявляются следом — всё от шапки раздела
  document.querySelectorAll('.section-title, .footer-brand').forEach((el) => watch(el, 'rv-rise', { trigger: el.parentElement }));
  document.querySelectorAll('.section-lede, .filters, .footer-text').forEach((el) => watch(el, 'rv-fade', { trigger: el.parentElement }));

  // календарь рисуется слева направо
  watch(document.getElementById('timeline'), 'rv-timeline');

  // плитки раскрываются по очереди слева направо в пределах ряда
  ['collage', 'mineGrid'].forEach((id) => {
    const grid = document.getElementById(id);
    if (!grid) return;
    const box = grid.getBoundingClientRect();
    grid.querySelectorAll(':scope > .tile, :scope > .add-tile').forEach((tile) => {
      const x = (tile.getBoundingClientRect().left - box.left) / (box.width || 1);
      watch(tile, 'rv-tile', { delay: Math.max(0, x) * 0.32 });
    });
  });
})();
