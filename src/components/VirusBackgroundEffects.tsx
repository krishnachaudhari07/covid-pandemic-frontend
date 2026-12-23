import React, { useEffect, useRef } from 'react';

type VirusHue = 'crimson' | 'rose' | 'coral';

interface VirusParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rvx: number;
  rvy: number;
  radius: number;
  rotation: number;
  rotationSpeed: number;
  wobblePhase: number;
  wobbleSpeed: number;
  alpha: number;
  sprite: HTMLCanvasElement;
  spriteHalf: number;
}

interface TrailPoint {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

interface TrailVirus {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number;
  maxAge: number;
  rotation: number;
  spin: number;
  hasSpikes: boolean;
}

interface ClickRipple {
  x: number;
  y: number;
  age: number;
  duration: number;
  maxRadius: number;
}

const VIRUS_PALETTES: Record<
  VirusHue,
  {
    bodyLight: string;
    bodyDark: string;
    stroke: string;
    spike: string;
    dot: string;
  }
> = {
  crimson: {
    bodyLight: 'rgba(251, 113, 133, 0.24)',
    bodyDark: 'rgba(225, 29, 72, 0.14)',
    stroke: 'rgba(225, 29, 72, 0.28)',
    spike: 'rgba(225, 29, 72, 0.30)',
    dot: 'rgba(255, 241, 242, 0.60)',
  },
  rose: {
    bodyLight: 'rgba(253, 164, 175, 0.25)',
    bodyDark: 'rgba(244, 63, 94, 0.13)',
    stroke: 'rgba(244, 63, 94, 0.26)',
    spike: 'rgba(244, 63, 94, 0.28)',
    dot: 'rgba(255, 241, 242, 0.62)',
  },
  coral: {
    bodyLight: 'rgba(252, 165, 165, 0.22)',
    bodyDark: 'rgba(239, 68, 68, 0.12)',
    stroke: 'rgba(248, 113, 113, 0.25)',
    spike: 'rgba(248, 113, 113, 0.27)',
    dot: 'rgba(254, 242, 242, 0.58)',
  },
};

/** Pre-render crisp virus sprites once onto offscreen canvases for silky 60-120fps blitting. */
function buildVirusSprite(
  radius: number,
  spikes: number,
  hue: VirusHue,
  dpr: number
): { canvas: HTMLCanvasElement; halfSize: number } {
  const palette = VIRUS_PALETTES[hue];
  const spikeLen = radius * 0.36;
  const knobRadius = Math.max(2, radius * 0.12);
  const halfSize = Math.ceil(radius + spikeLen + knobRadius + 4);
  const size = halfSize * 2;

  const off = document.createElement('canvas');
  off.width = Math.ceil(size * dpr);
  off.height = Math.ceil(size * dpr);
  const ctx = off.getContext('2d');
  if (!ctx) return { canvas: off, halfSize };

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.translate(halfSize, halfSize);

  ctx.strokeStyle = palette.spike;
  ctx.fillStyle = palette.spike;
  ctx.lineWidth = Math.max(1.3, radius * 0.082);
  ctx.lineCap = 'round';

  for (let i = 0; i < spikes; i++) {
    const angle = (i / spikes) * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const startR = radius * 0.9;
    const endR = radius + spikeLen;

    ctx.beginPath();
    ctx.moveTo(cos * startR, sin * startR);
    ctx.lineTo(cos * endR, sin * endR);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cos * endR, sin * endR, knobRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  const grad = ctx.createRadialGradient(-radius * 0.28, -radius * 0.28, radius * 0.1, 0, 0, radius);
  grad.addColorStop(0, palette.bodyLight);
  grad.addColorStop(1, palette.bodyDark);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = palette.stroke;
  ctx.lineWidth = Math.max(1.1, radius * 0.058);
  ctx.stroke();

  ctx.fillStyle = palette.dot;
  const innerOffsets = [
    [-0.32, -0.22, 0.13],
    [0.24, -0.3, 0.1],
    [0.34, 0.2, 0.12],
    [-0.2, 0.34, 0.11],
  ];
  for (const [ox, oy, or] of innerOffsets) {
    ctx.beginPath();
    ctx.arc(radius * ox, radius * oy, Math.max(1.3, radius * or), 0, Math.PI * 2);
    ctx.fill();
  }

  return { canvas: off, halfSize };
}

function createVirus(width: number, height: number, index: number, dpr: number): VirusParticle {
  const sizeRoll = Math.random();
  const radius =
    sizeRoll > 0.76
      ? 38 + Math.random() * 20
      : sizeRoll > 0.36
        ? 22 + Math.random() * 12
        : 13 + Math.random() * 6;

  const hues: VirusHue[] = ['crimson', 'rose', 'coral'];
  const spikes = radius > 28 ? 14 : radius > 16 ? 12 : 9;
  const hue = hues[index % hues.length];
  const { canvas, halfSize } = buildVirusSprite(radius, spikes, hue, dpr);

  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 24, // px/sec
    vy: (Math.random() - 0.5) * 20 - 4, // px/sec
    rvx: 0,
    rvy: 0,
    radius,
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: (Math.random() - 0.5) * 0.45, // rad/sec
    wobblePhase: Math.random() * Math.PI * 2,
    wobbleSpeed: 0.55 + Math.random() * 0.65, // rad/sec
    alpha: radius > 28 ? 0.42 : radius > 16 ? 0.5 : 0.56,
    sprite: canvas,
    spriteHalf: halfSize,
  };
}

/** Frame-rate independent exponential smoothing helper. */
function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export const VirusBackgroundEffects: React.FC = () => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const bgCanvas = bgCanvasRef.current;
    const pointerCanvas = pointerCanvasRef.current;
    if (!bgCanvas || !pointerCanvas) return;

    const bgCtx = bgCanvas.getContext('2d', { alpha: true });
    const ptCtx = pointerCanvas.getContext('2d', { alpha: true });
    if (!bgCtx || !ptCtx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const motionScale = prefersReduced ? 0.6 : 1;

    let width = Math.max(1, window.innerWidth);
    let height = Math.max(1, window.innerHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = (force = false) => {
      const nextWidth = Math.max(1, window.innerWidth || document.documentElement.clientWidth);
      const nextHeight = Math.max(1, window.innerHeight || document.documentElement.clientHeight);
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

      if (!force && nextWidth === width && nextHeight === height && nextDpr === dpr) {
        return;
      }

      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;

      bgCanvas.width = Math.floor(width * dpr);
      bgCanvas.height = Math.floor(height * dpr);
      bgCanvas.style.width = `${width}px`;
      bgCanvas.style.height = `${height}px`;
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      pointerCanvas.width = Math.floor(width * dpr);
      pointerCanvas.height = Math.floor(height * dpr);
      pointerCanvas.style.width = `${width}px`;
      pointerCanvas.style.height = `${height}px`;
      ptCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize(true);

    const virusCount = width < 768 ? 14 : 24;
    const viruses: VirusParticle[] = Array.from({ length: virusCount }, (_, i) =>
      createVirus(width, height, i, dpr)
    );

    const ribbon: TrailPoint[] = [];
    const trailViruses: TrailVirus[] = [];
    const ripples: ClickRipple[] = [];

    const mouse = {
      targetX: width / 2,
      targetY: height / 2,
      ringX: width / 2,
      ringY: height / 2,
      dotX: width / 2,
      dotY: height / 2,
      lastTrailX: width / 2,
      lastTrailY: height / 2,
      lastSpawnX: width / 2,
      lastSpawnY: height / 2,
      speed: 0,
      ringAngle: 0,
      scale: 1,
      opacity: 0,
      active: false,
      hoveringInteractive: false,
    };

    const spawnParticles = (x: number, y: number, count: number, burstSpeed = 68) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (0.35 + Math.random() * 0.65) * burstSpeed;
        trailViruses.push({
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 8,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 12,
          radius: 3 + Math.random() * 4,
          age: 0,
          maxAge: 0.45 + Math.random() * 0.35, // seconds
          rotation: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 4.5, // rad/sec
          hasSpikes: Math.random() > 0.35,
        });
      }
      if (trailViruses.length > 70) {
        trailViruses.splice(0, trailViruses.length - 70);
      }
    };

    let lastMoveStamp = 0;

    const recordMove = (clientX: number, clientY: number, target: EventTarget | null) => {
      const now = performance.now();
      // Ignore duplicate synthetic mousemove/pointermove events firing for the same sample
      if (
        now - lastMoveStamp < 4 &&
        Math.abs(clientX - mouse.targetX) < 0.5 &&
        Math.abs(clientY - mouse.targetY) < 0.5
      ) {
        return;
      }
      lastMoveStamp = now;

      if (!mouse.active) {
        mouse.ringX = clientX;
        mouse.ringY = clientY;
        mouse.dotX = clientX;
        mouse.dotY = clientY;
        mouse.lastTrailX = clientX;
        mouse.lastTrailY = clientY;
        mouse.lastSpawnX = clientX;
        mouse.lastSpawnY = clientY;
      }

      const stepDist = Math.hypot(clientX - mouse.targetX, clientY - mouse.targetY);
      mouse.targetX = clientX;
      mouse.targetY = clientY;
      mouse.speed = Math.min(40, mouse.speed * 0.65 + stepDist * 0.8);
      mouse.active = true;

      const el = target as HTMLElement | null;
      mouse.hoveringInteractive = Boolean(
        el?.closest?.('a, button, input, select, textarea, [role="button"]')
      );

      const spawnDist = Math.hypot(clientX - mouse.lastSpawnX, clientY - mouse.lastSpawnY);
      if (spawnDist >= 16) {
        spawnParticles(clientX, clientY, 1, 52);
        mouse.lastSpawnX = clientX;
        mouse.lastSpawnY = clientY;
      }
    };

    const recordBurst = (clientX: number, clientY: number) => {
      if (!mouse.active) {
        mouse.ringX = clientX;
        mouse.ringY = clientY;
        mouse.dotX = clientX;
        mouse.dotY = clientY;
      }
      mouse.active = true;
      mouse.targetX = clientX;
      mouse.targetY = clientY;
      ripples.push({
        x: clientX,
        y: clientY,
        age: 0,
        duration: 0.68, // seconds
        maxRadius: 72,
      });
      spawnParticles(clientX, clientY, 7, 105);
    };

    const supportsPointer = typeof window.PointerEvent !== 'undefined';

    const onPointerMove = (e: PointerEvent) => {
      recordMove(e.clientX, e.clientY, e.target);
    };
    const onMouseMove = (e: MouseEvent) => {
      recordMove(e.clientX, e.clientY, e.target);
    };
    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) recordMove(touch.clientX, touch.clientY, e.target);
    };
    const onPointerDown = (e: PointerEvent) => {
      recordBurst(e.clientX, e.clientY);
    };
    const onTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) recordBurst(touch.clientX, touch.clientY);
    };
    const onMouseLeave = () => {
      mouse.active = false;
    };
    const onResize = () => resize(false);

    window.addEventListener('resize', onResize, { passive: true });
    if (supportsPointer) {
      document.addEventListener('pointermove', onPointerMove, { passive: true, capture: true });
      document.addEventListener('pointerdown', onPointerDown, { passive: true, capture: true });
    } else {
      document.addEventListener('mousemove', onMouseMove, { passive: true, capture: true });
    }
    document.addEventListener('touchmove', onTouchMove, { passive: true, capture: true });
    document.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
    document.documentElement.addEventListener('mouseleave', onMouseLeave);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => resize(false));
      resizeObserver.observe(document.documentElement);
    }

    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      // Clamp dt so switching tabs or a single spike never causes jumps
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Smoothly interpolate cursor positions, speed, scale, opacity & rotation
      mouse.ringX = damp(mouse.ringX, mouse.targetX, 11, dt);
      mouse.ringY = damp(mouse.ringY, mouse.targetY, 11, dt);
      mouse.dotX = damp(mouse.dotX, mouse.targetX, 26, dt);
      mouse.dotY = damp(mouse.dotY, mouse.targetY, 26, dt);
      mouse.speed = damp(mouse.speed, 0, 6.5, dt);
      mouse.opacity = damp(mouse.opacity, mouse.active ? 1 : 0, 10, dt);

      const targetScale = mouse.hoveringInteractive
        ? 1.42
        : 1 + Math.min(0.24, mouse.speed * 0.009);
      mouse.scale = damp(mouse.scale, targetScale, 12, dt);
      mouse.ringAngle += (1.35 + mouse.speed * 0.09) * motionScale * dt;

      // Feed ribbon from smoothed cursor coordinates so curves stay liquid-smooth even during fast flicks
      if (mouse.opacity > 0.02) {
        const moveDist = Math.hypot(
          mouse.dotX - mouse.lastTrailX,
          mouse.dotY - mouse.lastTrailY
        );
        if (moveDist > 1.2) {
          ribbon.push({
            x: mouse.dotX,
            y: mouse.dotY,
            life: 0,
            maxLife: 0.34, // seconds
          });
          mouse.lastTrailX = mouse.dotX;
          mouse.lastTrailY = mouse.dotY;
          if (ribbon.length > 38) ribbon.shift();
        }
      }

      // 1. Background drifting cached virus sprites + soft cursor spotlight
      bgCtx.clearRect(0, 0, width, height);

      if (mouse.opacity > 0.02) {
        const glowAlpha = mouse.opacity;
        const glow = bgCtx.createRadialGradient(
          mouse.ringX,
          mouse.ringY,
          12,
          mouse.ringX,
          mouse.ringY,
          210
        );
        glow.addColorStop(0, `rgba(251, 113, 133, ${0.12 * glowAlpha})`);
        glow.addColorStop(0.5, `rgba(253, 164, 175, ${0.045 * glowAlpha})`);
        glow.addColorStop(1, 'rgba(253, 164, 175, 0)');
        bgCtx.fillStyle = glow;
        bgCtx.beginPath();
        bgCtx.arc(mouse.ringX, mouse.ringY, 210, 0, Math.PI * 2);
        bgCtx.fill();
      }

      const repulseRadius = 185;
      const repulseDamp = Math.exp(-3.6 * dt);

      for (let i = 0; i < viruses.length; i++) {
        const v = viruses[i];
        v.wobblePhase += v.wobbleSpeed * motionScale * dt;
        v.rotation += v.rotationSpeed * motionScale * dt;

        // Smooth velocity-based repulsion around cursor (no harsh position snapping)
        if (mouse.opacity > 0.05) {
          const dx = v.x - mouse.ringX;
          const dy = v.y - mouse.ringY;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.5 && dist < repulseRadius) {
            const strength = ((repulseRadius - dist) / repulseRadius) * 145 * dt * mouse.opacity;
            v.rvx += (dx / dist) * strength;
            v.rvy += (dy / dist) * strength;
          }
        }

        v.rvx *= repulseDamp;
        v.rvy *= repulseDamp;

        v.x += (v.vx + Math.sin(v.wobblePhase) * 10 + v.rvx) * motionScale * dt;
        v.y += (v.vy + Math.cos(v.wobblePhase * 0.8) * 8 + v.rvy) * motionScale * dt;

        const pad = v.radius + 42;
        if (v.x < -pad) v.x = width + pad;
        if (v.x > width + pad) v.x = -pad;
        if (v.y < -pad) v.y = height + pad;
        if (v.y > height + pad) v.y = -pad;

        bgCtx.save();
        bgCtx.globalAlpha = v.alpha;
        bgCtx.translate(v.x, v.y);
        bgCtx.rotate(v.rotation);
        bgCtx.drawImage(
          v.sprite,
          -v.spriteHalf,
          -v.spriteHalf,
          v.spriteHalf * 2,
          v.spriteHalf * 2
        );
        bgCtx.restore();
      }

      // 2. Always-on-top cursor tracking ring & center dot (pure GPU transform + opacity)
      const ring = ringRef.current;
      const dot = dotRef.current;
      if (ring && dot) {
        const vis = mouse.opacity > 0.01 ? mouse.opacity.toFixed(3) : '0';
        ring.style.opacity = vis;
        ring.style.transform = `translate3d(${(mouse.ringX - 22).toFixed(2)}px, ${(mouse.ringY - 22).toFixed(2)}px, 0) scale(${mouse.scale.toFixed(3)}) rotate(${mouse.ringAngle.toFixed(4)}rad)`;
        dot.style.opacity = vis;
        dot.style.transform = `translate3d(${(mouse.dotX - 4).toFixed(2)}px, ${(mouse.dotY - 4).toFixed(2)}px, 0)`;
      }

      // 3. Smoothly curved quadratic Bezier comet ribbon, trailing micro-viruses & click ripples
      ptCtx.clearRect(0, 0, width, height);

      if (mouse.opacity > 0.02) {
        const halo = ptCtx.createRadialGradient(
          mouse.ringX,
          mouse.ringY,
          4,
          mouse.ringX,
          mouse.ringY,
          68
        );
        halo.addColorStop(0, `rgba(251, 113, 133, ${0.11 * mouse.opacity})`);
        halo.addColorStop(0.55, `rgba(253, 164, 175, ${0.045 * mouse.opacity})`);
        halo.addColorStop(1, 'rgba(253, 164, 175, 0)');
        ptCtx.fillStyle = halo;
        ptCtx.beginPath();
        ptCtx.arc(mouse.ringX, mouse.ringY, 68, 0, Math.PI * 2);
        ptCtx.fill();
      }

      for (let i = ribbon.length - 1; i >= 0; i--) {
        ribbon[i].life += dt;
        if (ribbon[i].life >= ribbon[i].maxLife) {
          ribbon.splice(i, 1);
        }
      }

      if (ribbon.length > 2) {
        ptCtx.lineCap = 'round';
        ptCtx.lineJoin = 'round';

        for (let i = 1; i < ribbon.length - 1; i++) {
          const prev = ribbon[i - 1];
          const curr = ribbon[i];
          const next = ribbon[i + 1];

          const mid1X = (prev.x + curr.x) * 0.5;
          const mid1Y = (prev.y + curr.y) * 0.5;
          const mid2X = (curr.x + next.x) * 0.5;
          const mid2Y = (curr.y + next.y) * 0.5;

          const lifeRatio = Math.max(0, 1 - curr.life / curr.maxLife);
          const easedLife = lifeRatio * lifeRatio;
          const widthRatio = i / (ribbon.length - 1);

          // Soft outer rose glow curve
          ptCtx.beginPath();
          ptCtx.moveTo(mid1X, mid1Y);
          ptCtx.quadraticCurveTo(curr.x, curr.y, mid2X, mid2Y);
          ptCtx.strokeStyle = `rgba(253, 164, 175, ${easedLife * 0.24})`;
          ptCtx.lineWidth = Math.max(1.8, widthRatio * lifeRatio * 10);
          ptCtx.stroke();

          // Silky inner rose core curve
          ptCtx.beginPath();
          ptCtx.moveTo(mid1X, mid1Y);
          ptCtx.quadraticCurveTo(curr.x, curr.y, mid2X, mid2Y);
          ptCtx.strokeStyle = `rgba(244, 63, 94, ${easedLife * 0.42})`;
          ptCtx.lineWidth = Math.max(1, widthRatio * lifeRatio * 4);
          ptCtx.stroke();
        }
      }

      // Trailing spiked micro-virus particles with smooth exponential drag
      const particleDrag = Math.exp(-2.8 * dt);
      for (let i = trailViruses.length - 1; i >= 0; i--) {
        const p = trailViruses[i];
        p.age += dt;
        if (p.age >= p.maxAge) {
          trailViruses.splice(i, 1);
          continue;
        }

        const t = p.age / p.maxAge;
        const life = 1 - t;
        const smoothAlpha = Math.sin(life * Math.PI * 0.5) * 0.48;

        p.vx *= particleDrag;
        p.vy *= particleDrag;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.spin * dt;

        ptCtx.save();
        ptCtx.translate(p.x, p.y);
        ptCtx.rotate(p.rotation);
        ptCtx.globalAlpha = smoothAlpha;
        ptCtx.fillStyle = p.hasSpikes ? '#FB7185' : '#FDA4AF';

        const r = p.radius * (0.48 + life * 0.52);

        if (p.hasSpikes) {
          ptCtx.strokeStyle = '#F43F5E';
          ptCtx.lineWidth = 1;
          for (let s = 0; s < 6; s++) {
            const a = (s / 6) * Math.PI * 2;
            const ex = Math.cos(a) * (r + 3.8);
            const ey = Math.sin(a) * (r + 3.8);
            ptCtx.beginPath();
            ptCtx.moveTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85);
            ptCtx.lineTo(ex, ey);
            ptCtx.stroke();

            ptCtx.beginPath();
            ptCtx.arc(ex, ey, 1.05, 0, Math.PI * 2);
            ptCtx.fill();
          }
        }

        ptCtx.beginPath();
        ptCtx.arc(0, 0, r, 0, Math.PI * 2);
        ptCtx.fill();
        ptCtx.restore();
      }

      // Smooth cubic-eased double-ring click ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.age += dt;
        if (r.age >= r.duration) {
          ripples.splice(i, 1);
          continue;
        }

        const t = r.age / r.duration;
        const easeOut = 1 - Math.pow(1 - t, 3);
        const fade = Math.pow(1 - t, 1.6);
        const radius = 8 + easeOut * (r.maxRadius - 8);

        ptCtx.save();
        ptCtx.beginPath();
        ptCtx.arc(r.x, r.y, radius, 0, Math.PI * 2);
        ptCtx.strokeStyle = `rgba(244, 63, 94, ${fade * 0.44})`;
        ptCtx.lineWidth = 1.8;
        ptCtx.stroke();

        if (radius > 14) {
          ptCtx.beginPath();
          ptCtx.arc(r.x, r.y, radius * 0.62, 0, Math.PI * 2);
          ptCtx.strokeStyle = `rgba(251, 113, 133, ${fade * 0.3})`;
          ptCtx.lineWidth = 1.2;
          ptCtx.stroke();
        }
        ptCtx.restore();
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      if (supportsPointer) {
        document.removeEventListener('pointermove', onPointerMove, { capture: true });
        document.removeEventListener('pointerdown', onPointerDown, { capture: true });
      } else {
        document.removeEventListener('mousemove', onMouseMove, { capture: true });
      }
      document.removeEventListener('touchmove', onTouchMove, { capture: true });
      document.removeEventListener('touchstart', onTouchStart, { capture: true });
      document.documentElement.removeEventListener('mouseleave', onMouseLeave);
      resizeObserver?.disconnect();
    };
  }, []);

  return (
    <>
      {/* Drifting Cached Virus Sprites & Cursor Spotlight Canvas */}
      <canvas
        ref={bgCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
      />

      {/* Always-On-Top Smooth Bezier Ribbon Trail, Spiked Particles & Click Ripple Canvas */}
      <canvas
        ref={pointerCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[9998]"
      />

      {/* Silky Rotating Outer Bio-Ring & Center Tracking Dot */}
      <div
        ref={ringRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none fixed top-0 left-0 z-[9999] w-11 h-11 rounded-full border-2 border-dashed border-rose-400/65 bg-rose-300/8 shadow-[0_0_12px_rgba(251,113,133,0.20)] will-change-[transform,opacity]"
      />
      <div
        ref={dotRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none fixed top-0 left-0 z-[9999] w-2 h-2 rounded-full bg-rose-400/90 ring-2 ring-white/80 shadow-[0_0_8px_rgba(251,113,133,0.45)] will-change-[transform,opacity]"
      />
    </>
  );
};
