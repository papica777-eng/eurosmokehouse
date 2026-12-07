/**
 * Atmospheric Beechwood Smoke Typography & Ceiling-Gathering Engine for Euro Smokehouse.
 * Samples exact letter-stroke coordinates from the real `EURO / SMOKEHOUSE` heading,
 * emits delicate curling smoke wisps directly off every letter, drifts them upward with
 * organic turbulence + rare warm embers, and pools the smoke softly along the top ceiling.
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

/** Build a single pre-baked organic wispy smoke puff sprite (O(1) drawImage per particle, silky 60fps). */
function createSmokeSprite(warm: boolean): HTMLCanvasElement {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  // Multi-lobe irregular puff so clouds look like genuine curling woodsmoke, never uniform circles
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
function sampleHeadingAnchors(
  heroRect: DOMRect,
  titleEl: HTMLElement
): Anchor[] {
  const rect = titleEl.getBoundingClientRect();
  const relX = rect.left - heroRect.left;
  const relY = rect.top - heroRect.top;
  const rw = Math.max(40, Math.floor(rect.width));
  const rh = Math.max(40, Math.floor(rect.height));

  // Rasterize the heading text into an offscreen mask to sample true letter strokes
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
  const lineHeight = (parseFloat(cs.lineHeight) || fontSize * 0.94 / scale) * scale;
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

  // Initial measurement after fonts settle
  resize();
  if (document.fonts?.ready) {
    void document.fonts.ready.then(() => {
      if (!disposed) resize();
    });
  }

  // Pre-seed a soft gathered canopy of smoke at the very top of the page so it looks alive on frame 1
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

    // Emit fresh wisps peeling directly off the EURO SMOKEHOUSE letters
    if (particles.length < 135) {
      spawnLetterWisp();
      if (Math.random() < 0.55) spawnLetterWisp();
    }
    if (embers.length < 14 && Math.random() < 0.14) {
      spawnEmber();
    }

    // 1. Update & render curling smoke wisps + top ceiling pooling layer
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life++;
      const progress = p.life / p.maxLife;
      if (progress >= 1) {
        particles.splice(i, 1);
        continue;
      }

      // Gentle upward buoyancy + horizontal curl
      const curl = Math.sin(t * 1.3 + p.y * 0.014 + i * 0.37) * 0.32;
      p.x += p.vx + curl;
      p.y += p.vy;
      p.rot += p.vRot;

      // Subtle pointer air-draft swirl when cursor passes through the smoke
      const dx = p.x - pointerX;
      const dy = p.y - pointerY;
      const d = Math.hypot(dx, dy);
      if (d < 130 && d > 1) {
        const push = ((130 - d) / 130) * 0.9;
        p.vx += (dx / d) * push * 0.12;
        p.vy += (dy / d) * push * 0.08;
      }
      p.vx *= 0.985;

      // Top-of-page smoke pooling physics: smoke slows vertically at the top ceiling & spreads horizontally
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

      // Smooth fade-in from letter stroke, rich mid-drift, soft dissipation in ceiling canopy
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

    // 2. Subtle warm beechwood embers drifting upward off the letters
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
