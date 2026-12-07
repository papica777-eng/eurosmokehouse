/**
 * Photorealistic Cinemagraph & Beechwood Smoke Engine for Euro Smokehouse.
 * 1. Background Hero Cinemagraph: Keeps walls, windows, ceiling & steel rack frames 100% still
 *    while applying realistic hook-anchored pendulum sway (0px at top hook -> organic swing at
 *    bottom tip, with gentle curing-room ventilation gusts sweeping across individual columns)
 *    strictly inside the hanging lukanki / sausage & rib zones of `hero-curing-room.jpg`.
 * 2. Live Smoke Typography: Samples real pixel strokes from `EURO / SMOKEHOUSE`, emits curling
 *    woodsmoke & rare warm embers off every letter, and pools the smoke along the top ceiling.
 */

interface SmokeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  maxR: number;
  alpha: number;
  rot: number;
  vRot: number;
  life: number;
  maxLife: number;
  warm: boolean;
  isCeiling: boolean;
}

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
}

interface Anchor {
  x: number;
  y: number;
}

/** Normalized hanging-meat zones on `hero-curing-room.jpg` (1408 x 1056) — top edge is anchored to steel bar */
interface SwayZone {
  x0: number;
  x1: number;
  y0: number; // hook bar (0 sway)
  y1: number; // bottom tips (max pendulum sway)
  cols: number;
  ampPx: number;
  freq: number;
  phaseOffset: number;
}

const HANGING_ZONES: readonly SwayZone[] = [
  // Left foreground upper tier of hanging lukanki/kobasice
  { x0: 0.0, x1: 0.36, y0: 0.30, y1: 0.56, cols: 14, ampPx: 6.5, freq: 1.05, phaseOffset: 0.0 },
  // Left foreground lower tier of hanging lukanki/kobasice
  { x0: 0.0, x1: 0.36, y0: 0.62, y1: 0.96, cols: 14, ampPx: 5.2, freq: 0.92, phaseOffset: 1.7 },
  // Center distant curing rack in the misty background (very subtle draft)
  { x0: 0.45, x1: 0.545, y0: 0.46, y1: 0.60, cols: 5, ampPx: 2.2, freq: 0.85, phaseOffset: 2.8 },
  // Right upper tier of hanging smoked ribs & lukanki
  { x0: 0.63, x1: 1.0, y0: 0.28, y1: 0.58, cols: 14, ampPx: 6.2, freq: 0.98, phaseOffset: 0.9 },
  // Right lower tier of hanging lukanki
  { x0: 0.64, x1: 1.0, y0: 0.62, y1: 0.96, cols: 14, ampPx: 5.0, freq: 0.88, phaseOffset: 2.3 },
];

/** Build a single pre-baked organic wispy smoke puff sprite (O(1) drawImage per particle, 60fps). */
function createSmokeSprite(warm: boolean): HTMLCanvasElement {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const lobes = [
    { ox: 0, oy: 0, r: 54, a: 0.28 },
    { ox: -18, oy: -8, r: 38, a: 0.2 },
    { ox: 16, oy: 10, r: 40, a: 0.18 },
    { ox: 6, oy: -18, r: 34, a: 0.16 },
  ];

  const rgb = warm ? '235, 214, 188' : '226, 222, 215';
  for (const l of lobes) {
    const g = ctx.createRadialGradient(cx + l.ox, cy + l.oy, 2, cx + l.ox, cy + l.oy, l.r);
    g.addColorStop(0, `rgba(${rgb}, ${l.a})`);
    g.addColorStop(0.5, `rgba(${rgb}, ${(l.a * 0.42).toFixed(3)})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx + l.ox, cy + l.oy, l.r, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

/** Sample ONLY top-edge tip anchor points across selected letters of `EURO / SMOKEHOUSE` so thin smoke streams rise cleanly from letter tops (never covering the whole word). */
function sampleHeadingTopTips(heroRect: DOMRect, titleEl: HTMLElement, isMobile: boolean): Anchor[] {
  const rect = titleEl.getBoundingClientRect();
  const relX = rect.left - heroRect.left;
  const relY = rect.top - heroRect.top;
  const rw = Math.max(40, Math.floor(rect.width));
  const rh = Math.max(40, Math.floor(rect.height));

  // Pick 3–4 curated top-serif positions on mobile, 6 on desktop (exact visual alignment with EURO / SMOKEHOUSE)
  const lineH = rh * 0.5;
  const euroW = rw * 0.42;

  if (isMobile) {
    return [
      { x: relX + euroW * 0.14, y: relY + lineH * 0.12 }, // top of E in EURO
      { x: relX + euroW * 0.86, y: relY + lineH * 0.14 }, // top of O in EURO
      { x: relX + rw * 0.44, y: relY + lineH * 1.08 },    // top of K in SMOKEHOUSE
      { x: relX + rw * 0.88, y: relY + lineH * 1.1 },     // top of E in SMOKEHOUSE
    ];
  }

  return [
    { x: relX + euroW * 0.11, y: relY + lineH * 0.12 }, // E
    { x: relX + euroW * 0.58, y: relY + lineH * 0.13 }, // R
    { x: relX + euroW * 0.9, y: relY + lineH * 0.14 },  // O
    { x: relX + rw * 0.06, y: relY + lineH * 1.08 },    // S
    { x: relX + rw * 0.43, y: relY + lineH * 1.08 },    // K
    { x: relX + rw * 0.89, y: relY + lineH * 1.1 },     // E
  ];
}

/** Mounts the photorealistic swaying hanging-lukanki cinemagraph on the hero background canvas. */
export function mountSwayingLukankiBg(
  bgCanvas: HTMLCanvasElement,
  heroEl: HTMLElement,
  imgSrc: string
): () => void {
  const ctx = bgCanvas.getContext('2d', { alpha: false });
  if (!ctx) return () => {};

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const img = new Image();
  img.decoding = 'async';
  img.src = imgSrc;

  // Offscreen cover-fitted base frame so per-frame drawing is pure 2D slice blitting
  const baseBuf = document.createElement('canvas');
  const baseCtx = baseBuf.getContext('2d', { alpha: false });

  let w = 0;
  let h = 0;
  let ready = false;
  let disposed = false;
  let inView = true;
  let rafId = 0;
  let t = 0;

  // Cover-fit projection metrics (matches `object-fit: cover; object-position: center 42%`)
  let drawX = 0;
  let drawY = 0;
  let drawW = 0;
  let drawH = 0;

  const rebuildBase = () => {
    if (!baseCtx || !img.complete || img.naturalWidth === 0 || w <= 0 || h <= 0) return;
    baseBuf.width = w;
    baseBuf.height = h;
    const imgAspect = img.naturalWidth / img.naturalHeight;
    const boxAspect = w / h;
    if (boxAspect > imgAspect) {
      drawW = w;
      drawH = w / imgAspect;
      drawX = 0;
      drawY = (h - drawH) * 0.42;
    } else {
      drawH = h;
      drawW = h * imgAspect;
      drawX = (w - drawW) * 0.5;
      drawY = 0;
    }
    baseCtx.fillStyle = '#111010';
    baseCtx.fillRect(0, 0, w, h);
    baseCtx.drawImage(img, drawX, drawY, drawW, drawH);
    ready = true;
  };

  const resize = () => {
    const rect = heroEl.getBoundingClientRect();
    w = Math.max(320, Math.floor(rect.width));
    h = Math.max(420, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    bgCanvas.width = Math.floor(w * dpr);
    bgCanvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rebuildBase();
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });

  const io = new IntersectionObserver(
    (entries) => {
      inView = Boolean(entries[0]?.isIntersecting);
    },
    { rootMargin: '100px 0px' }
  );
  io.observe(heroEl);

  const drawFrame = () => {
    if (disposed) return;
    if (document.hidden || !inView) {
      rafId = window.requestAnimationFrame(drawFrame);
      return;
    }

    if (ready) {
      if (!reducedMotion) {
        t += 0.016;
      }

      // 1. Blit completely rock-solid architectural room background (walls, windows, steel frames never move!)
      ctx.drawImage(baseBuf, 0, 0, w, h);

      if (!reducedMotion) {
        // Gentle curing-room ventilation fan gust sweeping smoothly every ~7 seconds
        const fanGust = 0.52 + 0.48 * Math.sin(t * 0.44);
        const vStrips = 18;

        for (const zone of HANGING_ZONES) {
          const zx0 = drawX + zone.x0 * drawW;
          const zx1 = drawX + zone.x1 * drawW;
          const zy0 = drawY + zone.y0 * drawH;
          const zy1 = drawY + zone.y1 * drawH;
          const zW = zx1 - zx0;
          const zH = zy1 - zy0;
          if (zW <= 4 || zH <= 4) continue;

          // Clip strictly to the rack interior so steel pillars & room edges stay razor-clean
          ctx.save();
          ctx.beginPath();
          ctx.rect(zx0, zy0, zW, zH);
          ctx.clip();

          const colW = zW / zone.cols;
          const stripH = zH / vStrips;

          for (let c = 0; c < zone.cols; c++) {
            // Selective natural realism: some sausages catch the draft more strongly than heavy neighbors!
            const colSeed = (c + 1) * 1.93 + zone.phaseOffset;
            const catchFactor = 0.35 + 0.65 * Math.pow(Math.abs(Math.sin(colSeed * 2.17)), 1.4);
            // Travelling draft phase lag from left to right across the chamber
            const draftWave = Math.sin(t * zone.freq - c * 0.52 + zone.phaseOffset);
            const harmonic = Math.sin(t * zone.freq * 1.73 + colSeed) * 0.28;
            const tipSwing = (draftWave + harmonic) * zone.ampPx * fanGust * catchFactor;

            if (Math.abs(tipSwing) < 0.25) continue;

            const sx = zx0 + c * colW;
            const clampSx = Math.max(0, sx - 2);
            const clampW = Math.min(w - clampSx, colW + 4);
            if (clampW <= 1) continue;

            for (let s = 0; s < vStrips; s++) {
              const vFrac = (s + 0.5) / vStrips; // 0 at top steel hook -> 1 at bottom tip of lukanka
              // True pendulum curve: 0px at top hook, accelerating smoothly toward bottom tip
              const dx = tipSwing * Math.pow(vFrac, 1.38);
              const sy = zy0 + s * stripH;
              if (sy + stripH < 0 || sy > h) continue;
              const clampSy = Math.max(0, sy);
              const clampSh = Math.min(h - clampSy, stripH + 1.2);
              if (clampSh <= 0.5) continue;

              ctx.drawImage(
                baseBuf,
                clampSx,
                clampSy,
                clampW,
                clampSh,
                clampSx + dx,
                clampSy,
                clampW,
                clampSh
              );
            }
          }
          ctx.restore();
        }
      }
    }

    rafId = window.requestAnimationFrame(drawFrame);
  };

  img.onload = () => {
    if (disposed) return;
    rebuildBase();
    drawFrame();
  };
  if (img.complete && img.naturalWidth > 0) {
    rebuildBase();
    drawFrame();
  }

  return () => {
    disposed = true;
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    io.disconnect();
  };
}

/**
 * Slender, photorealistic curling woodsmoke ribbons rising strictly from the top tips
 * of selected letters in `EURO SMOKEHOUSE` and softly gathering into a thin veil at the top.
 */
export function mountSmokehouseSmoke(
  canvas: HTMLCanvasElement,
  heroEl: HTMLElement,
  titleEl: HTMLElement
): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return () => {};
  }

  const spriteCool = createSmokeSprite(false);
  const spriteWarm = createSmokeSprite(true);

  let w = 0;
  let h = 0;
  let isMobile = false;
  let tips: Anchor[] = [];
  let disposed = false;
  let inView = true;
  let rafId = 0;
  let t = 0;
  let pointerX = -9999;
  let pointerY = -9999;

  // Delicate pooled ceiling wisps (kept super subtle so mobile is never fogged out)
  const ceilingWisps: SmokeParticle[] = [];
  const embers: Ember[] = [];

  const resize = () => {
    const rect = heroEl.getBoundingClientRect();
    w = Math.max(320, Math.floor(rect.width));
    h = Math.max(420, Math.floor(rect.height));
    isMobile = w <= 680;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tips = sampleHeadingTopTips(rect, titleEl, isMobile);
  };

  resize();
  if (document.fonts?.ready) {
    void document.fonts.ready.then(() => {
      if (!disposed) resize();
    });
  }

  // Seed a subtle, refined gathered smoke layer strictly along the top ceiling
  const ceilingCount = isMobile ? 8 : 14;
  for (let i = 0; i < ceilingCount; i++) {
    ceilingWisps.push({
      x: Math.random() * w,
      y: 8 + Math.random() * (isMobile ? 54 : 88),
      vx: (Math.random() - 0.5) * 0.22,
      vy: 0,
      r: (isMobile ? 42 : 68) + Math.random() * (isMobile ? 38 : 65),
      maxR: 120,
      alpha: isMobile ? 0.065 + Math.random() * 0.055 : 0.085 + Math.random() * 0.075,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.003,
      life: Math.random() * 180,
      maxLife: 320 + Math.random() * 200,
      warm: i % 3 === 0,
      isCeiling: true,
    });
  }

  const spawnEmber = () => {
    if (tips.length === 0) return;
    const a = tips[Math.floor(Math.random() * tips.length)];
    embers.push({
      x: a.x + (Math.random() - 0.5) * 10,
      y: a.y + 4,
      vx: (Math.random() - 0.5) * 0.3,
      vy: -0.6 - Math.random() * 0.85,
      size: 1.0 + Math.random() * 1.3,
      life: 0,
      maxLife: 60 + Math.random() * 55,
    });
  };

  const onPointer = (e: PointerEvent) => {
    const rect = heroEl.getBoundingClientRect();
    pointerX = e.clientX - rect.left;
    pointerY = e.clientY - rect.top;
  };
  const onPointerLeave = () => {
    pointerX = -9999;
    pointerY = -9999;
  };

  window.addEventListener('resize', resize, { passive: true });
  heroEl.addEventListener('pointermove', onPointer, { passive: true });
  heroEl.addEventListener('pointerleave', onPointerLeave, { passive: true });

  const io = new IntersectionObserver(
    (entries) => {
      inView = Boolean(entries[0]?.isIntersecting);
    },
    { rootMargin: '80px 0px' }
  );
  io.observe(heroEl);

  /** Draw one photorealistic razor-slender curling smoke tendril rising cleanly from a letter's top serif all the way up to the top ceiling (never blurring the photo) */
  const drawSlenderStream = (origin: Anchor, idx: number) => {
    const riseHeight = Math.max(180, origin.y - 6);
    const segs = 36;
    const seed = idx * 2.17 + 0.7;
    const baseThick = isMobile ? 1.4 : 2.0;
    const maxThick = isMobile ? 7.5 : 11.5;
    const swayAmp = isMobile ? 11 : 19;

    // Build smooth sinuous spine from letter tip (u=0) straight up to top ceiling (u=1)
    const pts: Array<{ x: number; y: number }> = [];
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const y = origin.y - u * riseHeight;
      const envelope = Math.pow(u, 1.12);
      const wave1 = Math.sin(u * 5.6 - t * 1.6 + seed) * swayAmp * envelope;
      const wave2 = Math.cos(u * 9.8 - t * 2.25 + seed * 1.7) * (swayAmp * 0.3) * envelope;
      let x = origin.x + wave1 + wave2 + u * (idx % 2 === 0 ? 10 : -8);

      const dx = x - pointerX;
      const dy = y - pointerY;
      const dist = Math.hypot(dx, dy);
      if (dist < 110 && dist > 1) {
        x += (dx / dist) * ((110 - dist) / 110) * 14;
      }
      pts.push({ x, y });
    }

    // Ultra-clean 2-pass silky wisp (soft feathered edge + thin crisp core) — zero muddy fog over the photo
    const passes = [
      { widthMult: 2.0, alpha: isMobile ? 0.045 : 0.055, color: '230, 224, 216' },
      { widthMult: 0.65, alpha: isMobile ? 0.13 : 0.16, color: '244, 238, 228' },
    ];

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const pass of passes) {
      for (let s = 0; s < segs; s++) {
        const u = s / segs;
        const p0 = pts[s];
        const p1 = pts[s + 1];
        // Emerge delicately at letter tip, stay silky all the way up, merge cleanly into top ceiling haze
        const fadeIn = Math.min(1, u / 0.08);
        const fadeOut = u > 0.82 ? Math.pow(1 - (u - 0.82) / 0.18, 1.2) : 1;
        const pulse = 0.82 + 0.18 * Math.sin(t * 1.0 + seed + u * 3.4);
        const a = pass.alpha * fadeIn * fadeOut * pulse;
        if (a < 0.004) continue;

        const lw = (baseThick + (maxThick - baseThick) * Math.pow(u, 1.3)) * pass.widthMult;
        ctx.strokeStyle = `rgba(${pass.color}, ${a.toFixed(3)})`;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    }
  };

  const drawFrame = () => {
    if (disposed) return;
    if (document.hidden || !inView) {
      rafId = window.requestAnimationFrame(drawFrame);
      return;
    }

    t += 0.015;
    ctx.clearRect(0, 0, w, h);

    // 1. Subtle gathered ceiling haze at the very top of the viewport
    for (const cw of ceilingWisps) {
      cw.life++;
      if (cw.life >= cw.maxLife) cw.life = 0;
      cw.x += cw.vx + Math.sin(t * 0.45 + cw.rot) * 0.16;
      if (cw.x < -cw.r) cw.x = w + cw.r;
      if (cw.x > w + cw.r) cw.x = -cw.r;
      cw.rot += cw.vRot;

      const prog = cw.life / cw.maxLife;
      const a = cw.alpha * (0.55 + 0.45 * Math.sin(prog * Math.PI));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(cw.x, cw.y);
      ctx.rotate(cw.rot);
      ctx.drawImage(cw.warm ? spriteWarm : spriteCool, -cw.r, -cw.r * 0.65, cw.r * 2, cw.r * 1.3);
      ctx.restore();
    }

    // 2. Slender photorealistic curling smoke streams rising from the top tips of selected letters
    for (let i = 0; i < tips.length; i++) {
      drawSlenderStream(tips[i], i);
    }

    // 3. Rare delicate amber ember flecks drifting upward
    if (embers.length < (isMobile ? 5 : 9) && Math.random() < 0.08) {
      spawnEmber();
    }
    for (let i = embers.length - 1; i >= 0; i--) {
      const e = embers[i];
      e.life++;
      const prog = e.life / e.maxLife;
      if (prog >= 1) {
        embers.splice(i, 1);
        continue;
      }
      e.x += e.vx + Math.sin(t * 2.4 + i) * 0.22;
      e.y += e.vy;
      const a = Math.sin(prog * Math.PI) * 0.72;
      ctx.fillStyle = `rgba(212, 136, 42, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size * (1 - prog * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }

    rafId = window.requestAnimationFrame(drawFrame);
  };

  drawFrame();

  return () => {
    disposed = true;
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    heroEl.removeEventListener('pointermove', onPointer);
    heroEl.removeEventListener('pointerleave', onPointerLeave);
    io.disconnect();
  };
}

/**
 * Refined, whisper-thin click / phone tap evaporating smoke thread (0% CPU when idle).
 */
export function mountTapSmokeOverlay(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return () => {};
  }

  interface TapStrand {
    x: number;
    y: number;
    seed: number;
    height: number;
    sway: number;
    life: number;
    maxLife: number;
  }

  interface TapRing {
    x: number;
    y: number;
    r: number;
    endR: number;
    life: number;
    maxLife: number;
  }

  let w = 0;
  let h = 0;
  let disposed = false;
  let rafId = 0;
  let running = false;

  const strands: TapStrand[] = [];
  const rings: TapRing[] = [];

  const resize = () => {
    w = Math.max(320, window.innerWidth);
    h = Math.max(320, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const tick = () => {
    if (disposed) return;
    ctx.clearRect(0, 0, w, h);

    // 1. Crisp minimal 1px evaporating ring
    for (let i = rings.length - 1; i >= 0; i--) {
      const rg = rings[i];
      rg.life++;
      const p = rg.life / rg.maxLife;
      if (p >= 1) {
        rings.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - p, 3);
      const curR = rg.r + (rg.endR - rg.r) * ease;
      const a = (1 - p) * 0.2;
      ctx.strokeStyle = `rgba(239, 233, 223, ${a.toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, curR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Slender curling smoke thread rising & evaporating cleanly
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = strands.length - 1; i >= 0; i--) {
      const st = strands[i];
      st.life++;
      const p = st.life / st.maxLife;
      if (p >= 1) {
        strands.splice(i, 1);
        continue;
      }

      const rise = (1 - Math.pow(1 - p, 2.2)) * st.height;
      const fade = Math.sin(p * Math.PI) * Math.pow(1 - p, 0.7);
      const segs = 12;

      for (const pass of [
        { w: 5.5 + p * 6, a: 0.08 * fade },
        { w: 1.8 + p * 2, a: 0.16 * fade },
      ]) {
        if (pass.a < 0.004) continue;
        ctx.strokeStyle = `rgba(238, 232, 224, ${pass.a.toFixed(3)})`;
        ctx.lineWidth = pass.w;
        ctx.beginPath();
        for (let s = 0; s <= segs; s++) {
          const u = s / segs;
          const yy = st.y - u * rise - p * 12;
          const xx = st.x + Math.sin(u * 4.2 - p * 5 + st.seed) * st.sway * u;
          if (s === 0) ctx.moveTo(xx, yy);
          else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
      }
    }

    if (strands.length > 0 || rings.length > 0) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      running = false;
      ctx.clearRect(0, 0, w, h);
    }
  };

  const onPointerDown = (e: PointerEvent) => {
    const x = e.clientX;
    const y = e.clientY;
    rings.push({ x, y, r: 3, endR: 22, life: 0, maxLife: 20 });
    strands.push({
      x,
      y,
      seed: Math.random() * 6.28,
      height: 36 + Math.random() * 18,
      sway: 6 + Math.random() * 5,
      life: 0,
      maxLife: 40,
    });
    strands.push({
      x: x + (Math.random() - 0.5) * 6,
      y: y + 2,
      seed: Math.random() * 6.28,
      height: 28 + Math.random() * 16,
      sway: -(5 + Math.random() * 4),
      life: 0,
      maxLife: 36,
    });

    if (!running) {
      running = true;
      rafId = window.requestAnimationFrame(tick);
    }
  };

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });

  return () => {
    disposed = true;
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointerdown', onPointerDown);
  };
}
