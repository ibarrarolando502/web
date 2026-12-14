/*
 * Процедурные пейзажи для сцен. Всё рисуется в SVG по зерну (id события),
 * поэтому у каждой игры свой силуэт, но он одинаков при каждом открытии.
 *
 * Слои: sky (звёзды, планета) → far (дальний план) → [цифры / глиф] → front (полоса у горизонта)
 *       → near (передний план по краям: пальмы, ели, скалы, фонари, кристаллы).
 * Горизонт — нижняя граница слоёв far/front.
 */
(() => {
  'use strict';

  const W = 1600;   // ширина дальнего плана
  const H = 360;    // высота дальнего плана, y = H — линия горизонта
  const NW = 600;   // ближний план
  const NH = 900;

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
    };
  }

  const f = (n) => Math.round(n * 10) / 10;
  const svg = (vb, body, cls, par = 'xMidYMax slice') =>
    `<svg class="${cls}" viewBox="${vb}" preserveAspectRatio="${par}" aria-hidden="true" focusable="false">${body}</svg>`;

  /* ---------- примитивы ---------- */

  // Хребет методом смещения середины
  function ridge(r, base, amp, rough, flat) {
    let pts = [base - r() * amp, base - r() * amp];
    let spread = amp;
    for (let depth = 0; depth < 7; depth++) {
      const next = [];
      for (let i = 0; i < pts.length - 1; i++) {
        next.push(pts[i]);
        let mid = (pts[i] + pts[i + 1]) / 2 + (r() - 0.5) * spread;
        if (flat) mid = Math.min(mid, base - amp * 0.15);
        next.push(mid);
      }
      next.push(pts.at(-1));
      pts = next;
      spread *= rough;
    }
    const step = W / (pts.length - 1);
    let d = `M0,${H}`;
    for (const [i, y] of pts.entries()) d += `L${f(i * step)},${f(Math.min(y, H))}`;
    return d + `L${W},${H}Z`;
  }

  // Плоские столовые горы (для инопланетного пейзажа)
  function mesas(r, base, amp) {
    let d = `M0,${H}`;
    let x = 0;
    while (x < W) {
      const w = 80 + r() * 260;
      const h = base - amp * (0.3 + r() * 0.7);
      const s = 20 + r() * 40;
      d += `L${f(x)},${H}L${f(x + s)},${f(h)}L${f(x + w - s)},${f(h)}L${f(x + w)},${H}`;
      x += w - s * 0.6;
    }
    return d + `L${W},${H}Z`;
  }

  // Небоскрёбы: прямоугольники, ступенчатые крыши, шпили
  function towers(r, opt) {
    const out = [];
    let x = opt.from;
    while (x < opt.to) {
      const w = opt.minW + r() * (opt.maxW - opt.minW);
      const centre = 1 - Math.abs((x - W / 2) / (W / 2));
      const h = opt.minH + r() ** 1.6 * (opt.maxH - opt.minH) * (0.45 + centre * 0.55);
      out.push({ x, w, h, step: r() < 0.35, spire: r() < 0.22, dome: r() < 0.08 });
      x += w + (r() < 0.3 ? r() * opt.gap : 0);
    }
    let d = '';
    for (const t of out) {
      const top = H - t.h;
      d += `M${f(t.x)},${H}V${f(top)}H${f(t.x + t.w)}V${H}Z`;
      if (t.step) {
        const sw = t.w * 0.6;
        const sh = 8 + t.h * 0.08;
        d += `M${f(t.x + (t.w - sw) / 2)},${f(top + 1)}V${f(top - sh)}H${f(t.x + (t.w + sw) / 2)}V${f(top + 1)}Z`;
        t.h += sh;
      }
      if (t.spire) {
        const cx = t.x + t.w / 2;
        const sh = 20 + t.h * 0.25;
        d += `M${f(cx - 1.4)},${f(H - t.h + 1)}V${f(H - t.h - sh)}H${f(cx + 1.4)}V${f(H - t.h + 1)}Z`;
      }
      if (t.dome) {
        const cx = t.x + t.w / 2;
        d += `M${f(t.x)},${f(H - t.h + 1)}Q${f(cx)},${f(H - t.h - t.w * 0.8)} ${f(t.x + t.w)},${f(H - t.h + 1)}Z`;
      }
    }
    return { d, list: out };
  }

  function windows(r, list, density) {
    let d = '';
    for (const t of list) {
      if (t.w < 14) continue;
      const cols = Math.max(1, Math.floor((t.w - 6) / 7));
      const rows = Math.floor((t.h - 14) / 9);
      for (let row = 0; row < rows; row++) {
        for (let c = 0; c < cols; c++) {
          if (r() > density) continue;
          d += `M${f(t.x + 4 + c * 7)},${f(H - t.h + 10 + row * 9)}h3v4h-3Z`;
        }
      }
    }
    return d;
  }

  // Пальма: изогнутый ствол и листья из отдельных перышек
  function palm(r, x, base, h, lean) {
    const tx = x + lean * h;
    const ty = base - h;
    const cx = x + lean * h * 0.2 - lean * 30;
    const cy = base - h * 0.5;
    const w0 = h * 0.03;
    const w1 = h * 0.014;
    let d = `M${f(x - w0)},${base}Q${f(cx - w0 * 0.8)},${f(cy)} ${f(tx - w1)},${f(ty)}L${f(tx + w1)},${f(ty)}Q${f(cx + w0 * 0.8)},${f(cy)} ${f(x + w0)},${base}Z`;
    const angles = [-200, -170, -146, -122, -98, -76, -52, -28, -4, 22];
    for (const deg of angles) {
      if (r() < 0.12) continue;
      const a = ((deg + (r() - 0.5) * 16) * Math.PI) / 180;
      const L = h * (0.36 + r() * 0.14);
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const hz = Math.abs(dx);
      const p0 = [tx, ty];
      const p1 = [tx + dx * L * 0.55, ty + dy * L * 0.55 - L * 0.16 * hz];
      const p2 = [tx + dx * L, ty + dy * L * (1 - hz * 0.7) + L * 0.38 * hz];
      const at = (t) => {
        const u = 1 - t;
        return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
      };
      const tan = (t) => {
        const x1 = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
        const y1 = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
        const m = Math.hypot(x1, y1) || 1;
        return [x1 / m, y1 / m];
      };
      // стержень листа
      let left = '';
      let right = '';
      for (let t = 0; t <= 1.0001; t += 0.125) {
        const p = at(t);
        const tg = tan(t);
        const w = (1 - t) * h * 0.006 + 0.6;
        left += `${f(p[0] - tg[1] * w)},${f(p[1] + tg[0] * w)} `;
        right = `${f(p[0] + tg[1] * w)},${f(p[1] - tg[0] * w)} ` + right;
      }
      d += `M${left}L${right}Z`;
      // перышки
      for (let t = 0.1; t < 0.97; t += 0.065) {
        const p = at(t);
        const tg = tan(t);
        const len = L * 0.27 * (1 - t * 0.68) * (0.85 + r() * 0.3);
        const bw = L * 0.016;
        for (const s of [-1, 1]) {
          let vx = tg[0] * 0.55 - tg[1] * s * 0.85;
          let vy = tg[1] * 0.55 + tg[0] * s * 0.85 + 0.55;
          const m = Math.hypot(vx, vy) || 1;
          vx /= m;
          vy /= m;
          d += `M${f(p[0] - tg[0] * bw)},${f(p[1] - tg[1] * bw)}L${f(p[0] + tg[0] * bw)},${f(p[1] + tg[1] * bw)}L${f(p[0] + vx * len)},${f(p[1] + vy * len)}Z`;
        }
      }
    }
    // кокосы
    for (let i = 0; i < 3; i++) {
      const ox = (r() - 0.5) * h * 0.05;
      const rr = h * 0.012;
      d += `M${f(tx + ox - rr)},${f(ty + rr * 1.2)}a${f(rr)},${f(rr)} 0 1,0 ${f(rr * 2)},0a${f(rr)},${f(rr)} 0 1,0 ${f(-rr * 2)},0Z`;
    }
    return d;
  }

  // Ель: зубчатый силуэт
  function pine(r, x, base, h, w) {
    const tiers = h < 90 ? 4 + Math.floor(r() * 2) : 7 + Math.floor(r() * 4);
    let rightSide = '';
    let leftSide = '';
    for (let i = 1; i <= tiers; i++) {
      const k = i / tiers;
      const y = base - h + h * 0.88 * k;
      const yi = y - h * 0.045;
      const wo = (w / 2) * k * (0.9 + r() * 0.2);
      const wi = wo * 0.55;
      rightSide += `L${f(x + wo)},${f(y)}L${f(x + wi)},${f(yi + h * 0.012)}`;
      leftSide = `L${f(x - wi)},${f(yi + h * 0.012)}L${f(x - wo)},${f(y)}` + leftSide;
    }
    const tw = Math.max(2, w * 0.05);
    return `M${f(x)},${f(base - h)}${rightSide}L${f(x + tw)},${f(base - h * 0.12)}L${f(x + tw)},${base}L${f(x - tw)},${base}L${f(x - tw)},${f(base - h * 0.12)}${leftSide}Z`;
  }

  function forest(r, base, minH, maxH, count) {
    let d = '';
    for (let i = 0; i < count; i++) {
      const x = r() * W;
      const h = minH + r() * (maxH - minH);
      d += pine(r, x, base, h, h * (0.32 + r() * 0.12));
    }
    return d;
  }

  function crystal(r, x, base, h, lean) {
    const w = h * (0.14 + r() * 0.08);
    const tipX = x + lean * h;
    return `M${f(x - w / 2)},${base}L${f(x - w / 2 + lean * h * 0.7)},${f(base - h * 0.78)}L${f(tipX)},${f(base - h)}L${f(x + w / 2 + lean * h * 0.72)},${f(base - h * 0.8)}L${f(x + w / 2)},${base}Z`;
  }

  function stars(r, count, maxY) {
    let a = '';
    let b = '';
    for (let i = 0; i < count; i++) {
      const x = r() * 1600;
      const y = r() ** 1.4 * maxY;
      const s = r() < 0.12 ? 2.4 : 1.3;
      const p = `M${f(x)},${f(y)}h${s}v${s}h-${s}Z`;
      if (i % 2) a += p; else b += p;
    }
    return `<path class="star star-a" d="${a}"/><path class="star star-b" d="${b}"/>`;
  }

  /* ---------- сцены ---------- */

  const SCENES = {
    coast(r) {
      const back = ridge(r, H - 30, 60, 0.5, true);
      const city = towers(r, { from: 280, to: 1320, minW: 18, maxW: 58, minH: 30, maxH: 250, gap: 40 });
      const lights = windows(r, city.list, 0.22);
      const front = `M0,${H}V${H - 6}Q400,${H - 14} 800,${H - 8}T1600,${H - 7}V${H}Z`;
      const near = (seed) => {
        const q = rng(seed);
        let d = `M0,${NH}V${NH - 70}Q180,${NH - 120} 420,${NH - 60}T${NW},${NH - 30}V${NH}Z`;
        d += palm(q, 120, NH - 70, 760, 0.16);
        d += palm(q, 300, NH - 80, 560, -0.08);
        d += palm(q, 30, NH - 60, 420, 0.32);
        return d;
      };
      return {
        sun: { x: 50, y: 88, r: 36 },
        far: `<path class="sil-back" d="${back}"/><path class="sil-mid" d="${city.d}"/><path class="lights" d="${lights}"/>`,
        front: `<path class="sil-front" d="${front}"/>`,
        near,
        stars: false
      };
    },

    peaks(r) {
      const back = ridge(r, H - 120, 230, 0.56);
      const mid = ridge(r, H - 50, 140, 0.52);
      const front = ridge(r, H - 6, 34, 0.5);
      const near = (seed) => {
        const q = rng(seed);
        let d = `M0,${NH}V${NH - 260}`;
        let x = 0;
        let y = NH - 260;
        while (x < NW) {
          x += 20 + q() * 50;
          y = Math.min(NH - 20, y + (q() - 0.25) * 70);
          d += `L${f(x)},${f(y)}`;
        }
        d += `L${NW},${NH}Z`;
        d += pine(q, 90, NH - 230, 420, 70);
        d += pine(q, 170, NH - 200, 300, 56);
        return d;
      };
      return {
        sun: { x: 64, y: 46, r: 18 },
        far: `<path class="sil-back" d="${back}"/><path class="sil-mid" d="${mid}"/>`,
        front: `<path class="sil-front" d="${front}"/>`,
        near,
        stars: true
      };
    },

    orbit(r) {
      const back = mesas(r, H - 40, 150);
      let spires = '';
      for (let i = 0; i < 26; i++) {
        const x = r() * W;
        const h = 60 + r() * 200;
        spires += crystal(r, x, H, h, (r() - 0.5) * 0.12);
      }
      const front = ridge(r, H - 4, 26, 0.45);
      const near = (seed) => {
        const q = rng(seed);
        let d = `M0,${NH}V${NH - 90}Q260,${NH - 140} ${NW},${NH - 60}V${NH}Z`;
        const n = 6;
        for (let i = 0; i < n; i++) {
          const x = 40 + q() * 300;
          const h = 160 + q() * 520;
          d += crystal(q, x, NH - 80, h, (q() - 0.4) * 0.35);
        }
        return d;
      };
      return {
        sun: { x: 24, y: 30, r: 7 },
        planet: { x: 72, y: 26, r: 15, ring: r() * 20 - 18 },
        far: `<path class="sil-back" d="${back}"/><path class="sil-mid" d="${spires}"/>`,
        front: `<path class="sil-front" d="${front}"/>`,
        near,
        stars: true
      };
    },

    metro(r) {
      const back = towers(r, { from: 0, to: W, minW: 26, maxW: 80, minH: 40, maxH: 200, gap: 10 });
      const mid = towers(r, { from: 120, to: 1480, minW: 16, maxW: 60, minH: 50, maxH: 300, gap: 30 });
      const lights = windows(r, mid.list, 0.3);
      // эстакада
      let front = `M0,${H - 30}H${W}V${H - 22}H0Z`;
      for (let x = 30; x < W; x += 120) front += `M${x},${H}V${H - 22}h12V${H}Z`;
      front += `M0,${H}V${H - 6}H${W}V${H}Z`;
      const near = (seed) => {
        const q = rng(seed);
        let d = `M0,${NH}V${NH - 60}H${NW}V${NH}Z`;
        // перила
        d += `M0,${NH - 150}H${NW}v6H0Z`;
        for (let x = 10; x < NW; x += 70) d += `M${x},${NH - 60}V${NH - 150}h6V${NH - 60}Z`;
        // фонарь
        const lx = 120 + q() * 80;
        d += `M${lx},${NH - 60}V${NH - 640}h7V${NH - 60}Z`;
        d += `M${lx + 3},${NH - 636}Q${lx + 10},${NH - 700} ${lx + 90},${NH - 690}v6Q${lx + 16},${NH - 694} ${lx + 10},${NH - 636}Z`;
        d += `M${lx + 70},${NH - 690}h44l-6,16h-32Z`;
        return d;
      };
      return {
        sun: { x: 76, y: 30, r: 10 },
        lamp: true,
        far: `<path class="sil-back" d="${back.d}"/><path class="sil-mid" d="${mid.d}"/><path class="lights" d="${lights}"/>`,
        front: `<path class="sil-front" d="${front}"/>`,
        near,
        stars: true
      };
    },

    wilds(r) {
      const back = ridge(r, H - 110, 170, 0.55);
      const trees = forest(r, H - 20, 40, 110, 56);
      const front = forest(r, H, 20, 60, 84) + `M0,${H}V${H - 8}H${W}V${H}Z`;
      const near = (seed) => {
        const q = rng(seed);
        let d = `M0,${NH}V${NH - 50}Q300,${NH - 90} ${NW},${NH - 40}V${NH}Z`;
        d += pine(q, 110, NH - 40, 820, 280);
        d += pine(q, 290, NH - 50, 560, 200);
        d += pine(q, 20, NH - 30, 460, 170);
        return d;
      };
      return {
        sun: { x: 30, y: 36, r: 22 },
        far: `<path class="sil-back" d="${back}"/><path class="sil-mid" d="${trees}"/>`,
        front: `<path class="sil-front" d="${front}"/>`,
        near,
        stars: true
      };
    }
  };

  const cache = new Map();

  function build(scene, seedStr) {
    const key = `${scene}:${seedStr}`;
    if (cache.has(key)) return cache.get(key);
    // только свои сцены: 'toString', '__proto__' и т. п. дают coast
    const make = Object.hasOwn(SCENES, scene) ? SCENES[scene] : SCENES.coast;
    const seed = hash(seedStr);
    const s = make(rng(seed));
    let sky = '';
    if (s.stars) sky += stars(rng(seed ^ 0x9e3779b9), 140, 520);
    if (s.planet) {
      const p = s.planet;
      const cx = (p.x / 100) * 1600;
      const cy = (p.y / 100) * 900;
      const rad = (p.r / 100) * 900;
      sky += `<g class="planet" transform="rotate(${f(p.ring)} ${f(cx)} ${f(cy)})">` +
        `<ellipse class="planet-ring-back" cx="${f(cx)}" cy="${f(cy)}" rx="${f(rad * 1.9)}" ry="${f(rad * 0.42)}"/>` +
        `<circle class="planet-body" cx="${f(cx)}" cy="${f(cy)}" r="${f(rad)}"/>` +
        `<path class="planet-ring-front" d="M${f(cx - rad * 1.9)},${f(cy)}A${f(rad * 1.9)},${f(rad * 0.42)} 0 0,0 ${f(cx + rad * 1.9)},${f(cy)}"/>` +
        `</g>`;
    }
    const out = {
      sun: s.sun,
      lamp: !!s.lamp,
      sky: sky ? svg('0 0 1600 900', sky, 'layer-sky', 'xMidYMid slice') : '',
      far: svg(`0 0 ${W} ${H}`, s.far, 'layer-far'),
      front: svg(`0 0 ${W} ${H}`, s.front, 'layer-front'),
      nearL: svg(`0 0 ${NW} ${NH}`, `<path class="sil-near" d="${s.near(seed ^ 0x51ed27)}"/>`, 'layer-near layer-near-l', 'xMinYMax meet'),
      nearR: svg(`0 0 ${NW} ${NH}`, `<path class="sil-near" d="${s.near(seed ^ 0x2c1b3c6d)}"/>`, 'layer-near layer-near-r', 'xMinYMax meet')
    };
    cache.set(key, out);
    return out;
  }

  window.TMINUS_SCENES = { build, names: Object.keys(SCENES) };
})();
