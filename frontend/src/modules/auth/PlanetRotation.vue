<template>
  <div class="planet-rotation" aria-hidden="true">
    <canvas ref="canvasRef"></canvas>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useTheme } from '@/composables/useTheme';

type Star = {
  x: number;
  y: number;
  r: number;
  alpha: number;
  twinkle: number;
  phase: number;
};

type Particle = {
  x: number;
  y: number;
  z: number;
  size: number;
  alpha: number;
  flickerSpeed: number;
  flickerPhase: number;
  hueShift: number;
  bandBoost: number;
};

type RenderedParticle = {
  x: number;
  y: number;
  z: number;
  radius: number;
  alpha: number;
  scale: number;
  depth: number;
  hueShift: number;
};

type RingDust = {
  angle: number;
  distance: number;
  alpha: number;
  radius: number;
};

type Palette = {
  star: string;
  backgroundCenter: string;
  backgroundMid: string;
  glowA: string;
  glowB: string;
  atmosphereA: string;
  atmosphereB: string;
  shade: string;
  ring: string;
  ringBright: string;
  particleHue: number;
  particleSaturation: number;
  particleLightness: number;
  particleCoreAlpha: number;
};

const canvasRef = ref<HTMLCanvasElement | null>(null);
const { isDark } = useTheme();

let ctx: CanvasRenderingContext2D | null = null;
let animationFrame = 0;
let w = 0;
let h = 0;
let cx = 0;
let cy = 0;
let dpr = 1;
let sphereRadius = 180;
let glowRadius = 260;
let rotationY = 0;
let rotationX = -0.28;
let pulseScale = 1;
let reducedMotion = false;
let reducedMotionQuery: MediaQueryList | null = null;

const stars: Star[] = [];
const particles: Particle[] = [];
const frontParticles: RenderedParticle[] = [];
const backParticles: RenderedParticle[] = [];
const frontRingDust: RingDust[] = [];
const backRingDust: RingDust[] = [];

function getPalette(): Palette {
  if (isDark.value) {
    return {
      star: 'rgba(255,255,255,',
      backgroundCenter: 'rgba(16,28,74,0.2)',
      backgroundMid: 'rgba(8,14,32,0.07)',
      glowA: 'rgba(120,215,255,0.2)',
      glowB: 'rgba(78,134,255,0.12)',
      atmosphereA: 'rgba(255,255,255,0.12)',
      atmosphereB: 'rgba(92,204,255,0.1)',
      shade: 'rgba(0,0,0,0.38)',
      ring: 'rgba(180,220,255,',
      ringBright: 'rgba(255,255,255,',
      particleHue: 205,
      particleSaturation: 96,
      particleLightness: 72,
      particleCoreAlpha: 0.9
    };
  }

  return {
    star: 'rgba(62,88,128,',
    backgroundCenter: 'rgba(80,140,220,0.1)',
    backgroundMid: 'rgba(90,130,180,0.035)',
    glowA: 'rgba(60,130,210,0.12)',
    glowB: 'rgba(35,92,170,0.07)',
    atmosphereA: 'rgba(255,255,255,0.22)',
    atmosphereB: 'rgba(42,118,198,0.08)',
    shade: 'rgba(18,42,82,0.18)',
    ring: 'rgba(76,128,198,',
    ringBright: 'rgba(34,76,138,',
    particleHue: 212,
    particleSaturation: 78,
    particleLightness: 48,
    particleCoreAlpha: 0.72
  };
}

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function resize() {
  const canvas = canvasRef.value;
  if (!canvas || !ctx) {
    return;
  }

  const rect = canvas.getBoundingClientRect();
  dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
  w = Math.max(1, rect.width);
  h = Math.max(1, rect.height);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  cx = w < 900 ? w * 0.5 : w * 0.31;
  cy = w < 900 ? h * 0.38 : h * 0.5;
  sphereRadius = Math.max(136, Math.min(Math.min(w, h) * (w < 900 ? 0.28 : 0.24), 320));
  glowRadius = sphereRadius * 1.5;

  buildStars();
  buildSphere();
  buildRingDust();
  drawFrame(0);
}

function buildStars() {
  stars.length = 0;
  const count = w < 700 ? 90 : 180;
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: rand(0.45, isDark.value ? 1.8 : 1.25),
      alpha: rand(isDark.value ? 0.18 : 0.08, isDark.value ? 0.92 : 0.34),
      twinkle: rand(0.008, 0.03),
      phase: rand(0, Math.PI * 2)
    });
  }
}

function randomSpherePoint(radius: number) {
  const u = Math.random();
  const v = Math.random();
  const theta = Math.PI * 2 * u;
  const phi = Math.acos(2 * v - 1);
  const sinPhi = Math.sin(phi);

  return {
    x: radius * sinPhi * Math.cos(theta),
    y: radius * Math.cos(phi),
    z: radius * sinPhi * Math.sin(theta)
  };
}

function buildSphere() {
  particles.length = 0;
  const count = reducedMotion ? 700 : (w < 700 ? 1080 : 1680);

  for (let i = 0; i < count; i += 1) {
    const p = randomSpherePoint(sphereRadius);
    const band = Math.abs(p.y) / sphereRadius;
    particles.push({
      x: p.x,
      y: p.y,
      z: p.z,
      size: rand(0.9, 2.8),
      alpha: rand(isDark.value ? 0.38 : 0.28, isDark.value ? 1 : 0.76),
      flickerSpeed: rand(0.01, 0.05),
      flickerPhase: rand(0, Math.PI * 2),
      hueShift: rand(-18, 18),
      bandBoost: 1 - band * 0.44
    });
  }
}

function buildRingDust() {
  frontRingDust.length = 0;
  backRingDust.length = 0;

  for (let i = 0; i < 140; i += 1) {
    frontRingDust.push({
      angle: rand(Math.PI * 0.03, Math.PI * 0.97),
      distance: rand(1.18, 1.78),
      alpha: rand(0.08, isDark.value ? 0.28 : 0.16),
      radius: rand(0.7, 1.9)
    });
  }

  for (let i = 0; i < 110; i += 1) {
    backRingDust.push({
      angle: rand(Math.PI * 1.03, Math.PI * 1.97),
      distance: rand(1.18, 1.78),
      alpha: rand(0.04, isDark.value ? 0.15 : 0.1),
      radius: rand(0.6, 1.4)
    });
  }
}

function rotatePoint(x: number, y: number, z: number, ax: number, ay: number) {
  const cosX = Math.cos(ax);
  const sinX = Math.sin(ax);
  const cosY = Math.cos(ay);
  const sinY = Math.sin(ay);

  let dy = y * cosX - z * sinX;
  let dz = y * sinX + z * cosX;
  const dx = x * cosY + dz * sinY;
  dz = -x * sinY + dz * cosY;

  return { x: dx, y: dy, z: dz };
}

function project(point: { x: number; y: number; z: number }) {
  const perspective = 720;
  const scale = perspective / (perspective + point.z + sphereRadius * 0.7);

  return {
    x: cx + point.x * pulseScale * scale,
    y: cy + point.y * pulseScale * scale,
    scale,
    z: point.z
  };
}

function drawBackground(time: number, palette: Palette) {
  if (!ctx) return;

  const bg = ctx.createRadialGradient(cx, cy, sphereRadius * 0.1, cx, cy, Math.max(w, h) * 0.62);
  bg.addColorStop(0, palette.backgroundCenter);
  bg.addColorStop(0.48, palette.backgroundMid);
  bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  for (const star of stars) {
    const a = star.alpha * (0.55 + 0.45 * Math.sin(time * star.twinkle + star.phase));
    ctx.beginPath();
    ctx.globalAlpha = a;
    ctx.fillStyle = `${palette.star}1)`;
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlanetGlow(palette: Palette) {
  if (!ctx) return;

  const glow = ctx.createRadialGradient(
    cx - sphereRadius * 0.22 * pulseScale,
    cy - sphereRadius * 0.28 * pulseScale,
    sphereRadius * 0.12 * pulseScale,
    cx,
    cy,
    glowRadius * pulseScale
  );
  glow.addColorStop(0, palette.glowA);
  glow.addColorStop(0.36, palette.glowB);
  glow.addColorStop(0.72, isDark.value ? 'rgba(38,82,204,0.05)' : 'rgba(38,82,204,0.025)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, glowRadius * pulseScale, 0, Math.PI * 2);
  ctx.fill();
}

function drawAtmosphere(palette: Palette) {
  if (!ctx) return;

  const atmosphere = ctx.createRadialGradient(
    cx - sphereRadius * 0.3 * pulseScale,
    cy - sphereRadius * 0.35 * pulseScale,
    sphereRadius * 0.18 * pulseScale,
    cx,
    cy,
    sphereRadius * 1.08 * pulseScale
  );
  atmosphere.addColorStop(0, palette.atmosphereA);
  atmosphere.addColorStop(0.42, palette.atmosphereB);
  atmosphere.addColorStop(0.78, isDark.value ? 'rgba(73,124,255,0.06)' : 'rgba(73,124,255,0.035)');
  atmosphere.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = atmosphere;
  ctx.beginPath();
  ctx.arc(cx, cy, sphereRadius * 1.05 * pulseScale, 0, Math.PI * 2);
  ctx.fill();
}

function renderSphere(time: number, palette: Palette) {
  drawSaturnRing(time, true, palette);

  frontParticles.length = 0;
  backParticles.length = 0;

  for (const p of particles) {
    const r = rotatePoint(p.x, p.y, p.z, rotationX, rotationY);
    const projected = project(r);
    const flicker = reducedMotion ? 0.78 : 0.55 + 0.45 * Math.sin(time * p.flickerSpeed * 60 + p.flickerPhase);
    const depth = (r.z + sphereRadius) / (sphereRadius * 2);
    const brightness = 0.35 + depth * 0.9;
    const particle = {
      x: projected.x,
      y: projected.y,
      z: r.z,
      radius: p.size * projected.scale * pulseScale,
      alpha: p.alpha * flicker * brightness * p.bandBoost,
      scale: projected.scale,
      depth,
      hueShift: p.hueShift
    };

    if (r.z >= 0) {
      frontParticles.push(particle);
    } else {
      backParticles.push(particle);
    }
  }

  backParticles.sort((a, b) => a.z - b.z);
  frontParticles.sort((a, b) => a.z - b.z);

  drawParticleLayer(backParticles, false, palette);
  drawCoreShade(palette);
  drawParticleLayer(frontParticles, true, palette);
  drawSpecular();
  drawPulseHalo();
  drawSaturnRing(time, false, palette);
}

function drawCoreShade(palette: Palette) {
  if (!ctx) return;

  const shade = ctx.createRadialGradient(
    cx + sphereRadius * 0.2 * pulseScale,
    cy + sphereRadius * 0.15 * pulseScale,
    sphereRadius * 0.2 * pulseScale,
    cx,
    cy,
    sphereRadius * 1.02 * pulseScale
  );
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(0.56, isDark.value ? 'rgba(0,8,30,0.10)' : 'rgba(20,45,90,0.05)');
  shade.addColorStop(1, palette.shade);
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(cx, cy, sphereRadius * pulseScale, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticleLayer(layer: RenderedParticle[], front: boolean, palette: Palette) {
  if (!ctx) return;

  for (const p of layer) {
    const glowR = Math.max(1.5, p.radius * (front ? 3.4 : 2.1));
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowR);
    const a1 = Math.min(1, p.alpha * (front ? 0.95 : 0.42));
    const a2 = Math.min(1, p.alpha * (front ? 0.42 : 0.16));
    const hue = palette.particleHue + p.hueShift;
    g.addColorStop(0, `hsla(${hue}, ${palette.particleSaturation}%, ${palette.particleLightness + 8}%, ${a1})`);
    g.addColorStop(0.36, `hsla(${hue + 10}, ${palette.particleSaturation}%, ${palette.particleLightness}%, ${a2})`);
    g.addColorStop(1, `hsla(${hue + 24}, ${palette.particleSaturation}%, ${palette.particleLightness}%, 0)`);

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.fillStyle = `rgba(255,255,255,${Math.min(1, p.alpha * (front ? palette.particleCoreAlpha : 0.28))})`;
    ctx.arc(p.x, p.y, Math.max(0.55, p.radius), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSpecular() {
  if (!ctx) return;

  const spec = ctx.createRadialGradient(
    cx - sphereRadius * 0.34 * pulseScale,
    cy - sphereRadius * 0.34 * pulseScale,
    0,
    cx - sphereRadius * 0.34 * pulseScale,
    cy - sphereRadius * 0.34 * pulseScale,
    sphereRadius * 0.55 * pulseScale
  );
  spec.addColorStop(0, isDark.value ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.18)');
  spec.addColorStop(0.24, isDark.value ? 'rgba(197,240,255,0.17)' : 'rgba(80,145,220,0.08)');
  spec.addColorStop(0.58, isDark.value ? 'rgba(135,205,255,0.05)' : 'rgba(80,145,220,0.025)');
  spec.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = spec;
  ctx.beginPath();
  ctx.arc(cx, cy, sphereRadius * pulseScale, 0, Math.PI * 2);
  ctx.fill();
}

function drawPulseHalo() {
  if (!ctx) return;

  const haloAlpha = reducedMotion ? 0.04 : 0.04 + (pulseScale - 1) * 0.75;
  const halo = ctx.createRadialGradient(
    cx,
    cy,
    sphereRadius * 0.7 * pulseScale,
    cx,
    cy,
    sphereRadius * 1.45 * pulseScale
  );
  halo.addColorStop(0, 'rgba(120,210,255,0)');
  halo.addColorStop(0.55, `rgba(120,210,255,${Math.max(0, haloAlpha)})`);
  halo.addColorStop(1, 'rgba(120,210,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, sphereRadius * 1.45 * pulseScale, 0, Math.PI * 2);
  ctx.fill();
}

function drawSaturnRing(time: number, backHalf: boolean, palette: Palette) {
  if (!ctx) return;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.32 + Math.sin(time * 0.35) * 0.015);
  ctx.scale(1, 0.42);

  const innerR = sphereRadius * 1.18 * pulseScale;
  const outerR = sphereRadius * 1.78 * pulseScale;
  const start = backHalf ? Math.PI * 1.02 : Math.PI * 0.02;
  const end = backHalf ? Math.PI * 1.98 : Math.PI * 0.98;

  for (let i = 0; i < 28; i += 1) {
    const r = innerR + (outerR - innerR) * (i / 27);
    const alphaBase = backHalf ? 0.07 : 0.15;
    const alpha = alphaBase * (1 - i / 34);
    ctx.beginPath();
    ctx.strokeStyle = `${palette.ring}${alpha})`;
    ctx.lineWidth = 1.2 + (i % 3) * 0.28;
    ctx.arc(0, 0, r, start, end);
    ctx.stroke();
  }

  const grad = ctx.createLinearGradient(-outerR, 0, outerR, 0);
  grad.addColorStop(0, `${palette.ringBright}0)`);
  grad.addColorStop(0.16, `${palette.ringBright}${backHalf ? 0.09 : 0.16})`);
  grad.addColorStop(0.5, `${palette.ringBright}${backHalf ? 0.14 : 0.24})`);
  grad.addColorStop(0.84, `${palette.ringBright}${backHalf ? 0.09 : 0.16})`);
  grad.addColorStop(1, `${palette.ringBright}0)`);

  ctx.strokeStyle = grad;
  ctx.lineWidth = sphereRadius * 0.22 * pulseScale;
  ctx.beginPath();
  ctx.arc(0, 0, (innerR + outerR) / 2, start, end);
  ctx.stroke();

  const dust = backHalf ? backRingDust : frontRingDust;
  for (const item of dust) {
    const rr = innerR + (outerR - innerR) * ((item.distance - 1.18) / 0.6);
    const x = Math.cos(item.angle) * rr;
    const y = Math.sin(item.angle) * rr;
    ctx.beginPath();
    ctx.fillStyle = `${palette.ringBright}${item.alpha})`;
    ctx.arc(x, y, item.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawOuterRing(time: number, palette: Palette) {
  if (!ctx) return;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(time * 0.00018);
  ctx.strokeStyle = `${palette.ring}${isDark.value ? 0.08 : 0.06})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, sphereRadius * 2.05 * pulseScale, sphereRadius * 0.68 * pulseScale, 0.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawFrame(time: number) {
  if (!ctx) return;

  const palette = getPalette();
  if (!reducedMotion) {
    rotationY += 0.008;
    pulseScale = 1 + Math.sin(time * 1.7) * 0.04;
  } else {
    rotationY = 0.64;
    pulseScale = 1;
  }

  ctx.clearRect(0, 0, w, h);
  drawBackground(time, palette);
  drawPlanetGlow(palette);
  drawAtmosphere(palette);
  renderSphere(time, palette);
  drawOuterRing(time * 1000, palette);
}

function animate(timestamp: number) {
  drawFrame(timestamp * 0.001);
  animationFrame = window.requestAnimationFrame(animate);
}

function startAnimation() {
  window.cancelAnimationFrame(animationFrame);
  if (reducedMotion) {
    drawFrame(0);
    return;
  }
  animationFrame = window.requestAnimationFrame(animate);
}

function handleReducedMotionChange(event: MediaQueryListEvent) {
  reducedMotion = event.matches;
  buildSphere();
  startAnimation();
}

watch(isDark, () => {
  buildStars();
  buildSphere();
  buildRingDust();
  if (reducedMotion) {
    drawFrame(0);
  }
});

onMounted(() => {
  const canvas = canvasRef.value;
  if (!canvas) {
    return;
  }

  ctx = canvas.getContext('2d');
  if (!ctx) {
    return;
  }

  reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion = reducedMotionQuery.matches;
  reducedMotionQuery.addEventListener('change', handleReducedMotionChange);
  window.addEventListener('resize', resize);
  resize();
  startAnimation();
});

onBeforeUnmount(() => {
  window.cancelAnimationFrame(animationFrame);
  window.removeEventListener('resize', resize);
  reducedMotionQuery?.removeEventListener('change', handleReducedMotionChange);
});
</script>

<style scoped lang="scss">
.planet-rotation {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
}

.planet-rotation canvas {
  display: block;
  width: 100%;
  height: 100%;
  opacity: 0.96;
}

:global(:root[data-theme='light']) .planet-rotation canvas {
  opacity: 0.72;
}

@media (max-width: 960px) {
  .planet-rotation canvas {
    opacity: 0.42;
  }
}
</style>
