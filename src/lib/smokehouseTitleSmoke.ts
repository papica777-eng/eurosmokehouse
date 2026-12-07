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

/** Sample emitter anchor points directly across the real rendered `EURO / SMOKEHOUSE` heading pixels. */
function sampleHeadingAnchors(heroRect: DOMRect, titleEl: HTMLElement): Anchor[] {
  const rect = titleEl.getBoundingClientRect();
  const relX = rect.left - heroRect.left;
  const relY = rect.top - heroRect.top;
  const rw = Math.max(40, Math.floor(rect.width));
  const rh = Math.max(40, Math.floor(rect.height));

  const scale = 0.5;
  const ow = Math.max(40, Math.floor(rw * scale));
  const oh = Math.max(40, Math.floor(rh * scale));
  const off = document.createElement('canvas');
  off.width = ow;
  off.height = oh;
  const octx = off.getContext('2d');
  if (!octx) return [];

  const cs = window.getComputedStyle(titleEl);
  const fontSize = Math.max(24, parseFloat(cs.fontSize) || 96) * scale;
  const lineHeight = (parseFloat(cs.lineHeight) || (fontSize * 0.94) / scale) * scale;
  octx.fillStyle = '#ffffff';
  octx.font = `${cs.fontWeight || '600'} ${fontSize}px ${cs.fontFamily || 'Georgia, serif'}`;
  octx.textBaseline = 'top';
  octx.fillText('EURO', 0, 0);
  octx.fillText('SMOKEHOUSE', 0, lineHeight);

  const imgData = octx.getImageData(0, 0, ow, oh).data;
  const pts: Anchor[] = [];
  const step = 5;
  for (let y = 0; y < oh; y += step) {
    for (let x = 0; x < ow; x += step) {
      const a = imgData[(y * ow + x) * 4 + 3];
      if (a > 110) {
        pts.push({
          x: relX + x / scale,
          y: relY + y / scale,
        });
      }
    }
  }
  return pts;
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
  let anchors: Anchor[] = [];
  let disposed = false;
  let inView = true;
  let rafId = 0;
  let t = 0;
  let pointerX = -9999;
  let pointerY = -9999;

  const particles: SmokeParticle[] = [];
  const embers: Ember[] = [];

  const resize = () => {
    const rect = heroEl.getBoundingClientRect();
    w = Math.max(320, Math.floor(rect.width));
    h = Math.max(420, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    anchors = sampleHeadingAnchors(rect, titleEl);
  };

  resize();
  if (document.fonts?.ready) {
    void document.fonts.ready.then(() => {
      if (!disposed) resize();
    });
  }

  const seedCeiling = () => {
    for (let i = 0; i < 26; i++) {
      particles.push({
        x: Math.random() * w,
        y: 10 + Math.random() * 105,
        vx: (Math.random() - 0.5) * 0.32,
        vy: -0.02 - Math.random() * 0.05,
        r: 72 + Math.random() * 95,
        maxR: 135 + Math.random() * 85,
        alpha: 0.14 + Math.random() * 0.14,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.004,
        life: Math.random() * 140,
        maxLife: 260 + Math.random() * 180,
        warm: Math.random() < 0.3,
        isCeiling: true,
      });
    }
  };
  seedCeiling();

  const spawnLetterWisp = () => {
    if (anchors.length === 0) return;
    const a = anchors[Math.floor(Math.random() * anchors.length)];
    particles.push({
      x: a.x + (Math.random() - 0.5) * 8,
      y: a.y + (Math.random() - 0.5) * 6,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -0.58 - Math.random() * 0.72,
      r: 14 + Math.random() * 16,
      maxR: 98 + Math.random() * 78,
      alpha: 0.22 + Math.random() * 0.14,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.012,
      life: 0,
      maxLife: 240 + Math.random() * 190,
      warm: Math.random() < 0.35,
      isCeiling: false,
    });
  };

  const spawnEmber = () => {
    if (anchors.length === 0) return;
    const a = anchors[Math.floor(Math.random() * anchors.length)];
    embers.push({
      x: a.x + (Math.random() - 0.5) * 18,
      y: a.y + 8,
      vx: (Math.random() - 0.5) * 0.45,
      vy: -0.75 - Math.random() * 1.1,
      size: 1.1 + Math.random() * 1.6,
      life: 0,
      maxLife: 65 + Math.random() * 65,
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

  const drawFrame = () => {
    if (disposed) return;
    if (document.hidden || !inView) {
      rafId = window.requestAnimationFrame(drawFrame);
      return;
    }

    t += 0.014;
    ctx.clearRect(0, 0, w, h);

    if (particles.length < 135) {
      spawnLetterWisp();
      if (Math.random() < 0.55) spawnLetterWisp();
    }
    if (embers.length < 14 && Math.random() < 0.14) {
      spawnEmber();
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life++;
      const progress = p.life / p.maxLife;
      if (progress >= 1) {
        particles.splice(i, 1);
        continue;
      }

      const curl = Math.sin(t * 1.3 + p.y * 0.014 + i * 0.37) * 0.32;
      p.x += p.vx + curl;
      p.y += p.vy;
      p.rot += p.vRot;

      const dx = p.x - pointerX;
      const dy = p.y - pointerY;
      const d = Math.hypot(dx, dy);
      if (d < 130 && d > 1) {
        const push = ((130 - d) / 130) * 0.9;
        p.vx += (dx / d) * push * 0.12;
        p.vy += (dy / d) * push * 0.08;
      }
      p.vx *= 0.985;

      if (p.y < 125) {
        p.vy *= 0.935;
        if (p.y < 38) {
          p.y = 38 + (p.y - 38) * 0.5;
          p.vy = Math.max(p.vy, -0.04);
        }
        p.vx += Math.sin(t * 0.6 + i) * 0.018;
        p.r = Math.min(p.maxR * 1.45, p.r + 0.38);
      } else {
        p.r += (p.maxR - p.r) * 0.012;
      }

      const fadeIn = Math.min(1, progress / 0.12);
      const fadeOut = progress > 0.72 ? 1 - (progress - 0.72) / 0.28 : 1;
      const ceilingBoost = p.y < 130 ? 1.18 : 1.0;
      const a = Math.min(0.45, p.alpha * fadeIn * fadeOut * ceilingBoost);

      if (a > 0.004) {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const dSize = p.r * 2;
        ctx.drawImage(p.warm ? spriteWarm : spriteCool, -p.r, -p.r, dSize, dSize);
        ctx.restore();
      }
    }

    for (let i = embers.length - 1; i >= 0; i--) {
      const e = embers[i];
      e.life++;
      const prog = e.life / e.maxLife;
      if (prog >= 1) {
        embers.splice(i, 1);
        continue;
      }
      e.x += e.vx + Math.sin(t * 2.6 + i) * 0.28;
      e.y += e.vy;
      const a = Math.sin(prog * Math.PI) * 0.78;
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
 * Refined, ultra-lightweight click / touch smoke-evaporation feedback across the whole viewport.
 * Idle cost = 0% CPU (the rAF loop automatically sleeps whenever all wisps have evaporated).
 */
export function mountTapSmokeOverlay(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return () => {};
  }

  const spriteCool = createSmokeSprite(false);
  const spriteWarm = createSmokeSprite(true);

  interface TapPuff {
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
    endR: number;
    alpha: number;
    rot: number;
    vRot: number;
    life: number;
    maxLife: number;
    warm: boolean;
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

  const puffs: TapPuff[] = [];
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

    // 1. Whisper-thin evaporating ring pulse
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
      const a = (1 - p) * 0.22;
      ctx.strokeStyle = `rgba(239, 233, 223, ${a.toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, curR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Delicate curling wisps that rise and evaporate cleanly
    for (let i = puffs.length - 1; i >= 0; i--) {
      const pf = puffs[i];
      pf.life++;
      const p = pf.life / pf.maxLife;
      if (p >= 1) {
        puffs.splice(i, 1);
        continue;
      }
      const easeOut = 1 - Math.pow(1 - p, 2.2);
      pf.x += pf.vx + Math.sin(pf.life * 0.12 + pf.rot) * 0.22;
      pf.y += pf.vy * (1 - p * 0.45);
      pf.vx *= 0.965;
      pf.rot += pf.vRot;

      const curR = pf.r + (pf.endR - pf.r) * easeOut;
      const fadeIn = Math.min(1, p / 0.14);
      const fadeOut = Math.pow(1 - p, 1.6);
      const a = pf.alpha * fadeIn * fadeOut;

      if (a > 0.004) {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(pf.x, pf.y);
        ctx.rotate(pf.rot);
        ctx.drawImage(pf.warm ? spriteWarm : spriteCool, -curR, -curR, curR * 2, curR * 2);
        ctx.restore();
      }
    }

    if (puffs.length > 0 || rings.length > 0) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      running = false;
      ctx.clearRect(0, 0, w, h);
    }
  };

  const onPointerDown = (e: PointerEvent) => {
    const x = e.clientX;
    const y = e.clientY;

    rings.push({ x, y, r: 4, endR: 28, life: 0, maxLife: 24 });

    // 6 whisper-soft wisps rising & evaporating naturally
    const count = 6;
    for (let k = 0; k < count; k++) {
      const ang = (k / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
      const spd = 0.28 + Math.random() * 0.45;
      puffs.push({
        x: x + Math.cos(ang) * 3,
        y: y + Math.sin(ang) * 3,
        vx: Math.cos(ang) * spd,
        vy: -0.55 - Math.random() * 0.7 + Math.sin(ang) * 0.18,
        r: 9 + Math.random() * 6,
        endR: 34 + Math.random() * 24,
        alpha: 0.18 + Math.random() * 0.09,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.025,
        life: 0,
        maxLife: 48 + Math.random() * 26,
        warm: k % 3 === 0,
      });
    }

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
