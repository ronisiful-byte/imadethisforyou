import { PALETTE, rgba, rgbaChannels, type PaletteKey } from "./palette";
import { getTheme, type Theme } from "./themes";
import type { ThemeKey } from "./types";

/**
 * Night-lake fireworks engine.
 *
 * This is a browser translation of the time-driven renderer in fireworks.py:
 * closed-form drag + gravity travel, golden-spiral sphere bursts, launch
 * streaks, senrin child shells, crackle splits, twinkling, rim-lit ridges,
 * pagoda silhouette, a shimmering reflection, and additive bloom sprites.
 */

const TAU = Math.PI * 2;
const DRAG = 2.4;
const LOOP_SECONDS = 31;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

interface Cue {
  t: number;
  x: number;
  y: number;
  r: number;
  tone: number;
  life: number;
  rise: number;
  senrin: number;
  crackle: boolean;
}

function cue(
  t: number,
  x: number,
  y: number,
  r: number,
  tone: number,
  extra: Partial<Pick<Cue, "life" | "rise" | "senrin" | "crackle">> = {},
): Cue {
  return { t, x, y, r, tone, life: 3.25, rise: 0.85, senrin: 0, crackle: false, ...extra };
}

/** A 31-second looping show: a bright opening, breathing clusters, a finale. */
const SHOW: Cue[] = [
  cue(0.35, 0.62, 0.47, 0.235, 0, { senrin: 8, life: 3.5 }),
  cue(1.05, 0.21, 0.56, 0.155, 1),
  cue(2.05, 0.8, 0.5, 0.175, 0, { senrin: 5, life: 3.2 }),
  cue(4.1, 0.38, 0.49, 0.17, 1, { senrin: 5 }),
  cue(4.45, 0.7, 0.56, 0.15, 0, { crackle: true }),
  cue(6.3, 0.52, 0.46, 0.235, 1, { senrin: 8, life: 3.8 }),
  cue(6.65, 0.18, 0.53, 0.14, 0, { life: 2.7 }),
  cue(6.95, 0.82, 0.5, 0.155, 1, { crackle: true }),
  cue(9.2, 0.3, 0.54, 0.185, 0, { senrin: 5 }),
  cue(9.55, 0.73, 0.48, 0.175, 1, { crackle: true }),
  cue(11.55, 0.53, 0.57, 0.2, 0, { senrin: 7 }),
  cue(11.9, 0.18, 0.47, 0.14, 1),
  cue(13.65, 0.84, 0.54, 0.165, 0, { crackle: true }),
  cue(14.0, 0.4, 0.5, 0.175, 1, { senrin: 4 }),
  cue(15.7, 0.62, 0.47, 0.225, 0, { senrin: 8, life: 3.8 }),
  cue(16.05, 0.24, 0.56, 0.15, 1),
  cue(16.4, 0.82, 0.52, 0.15, 0),
  cue(18.05, 0.52, 0.48, 0.245, 1, { senrin: 9, life: 4.0, crackle: true }),
  cue(18.4, 0.16, 0.53, 0.155, 0),
  cue(18.75, 0.85, 0.5, 0.16, 1),
  cue(20.55, 0.34, 0.52, 0.17, 0, { senrin: 5 }),
  cue(20.92, 0.69, 0.55, 0.195, 1, { senrin: 6, crackle: true }),
  cue(22.55, 0.5, 0.47, 0.23, 0, { senrin: 7, life: 3.8 }),
  cue(22.9, 0.21, 0.55, 0.14, 1),
  cue(23.25, 0.8, 0.52, 0.15, 0, { crackle: true }),
  cue(24.95, 0.55, 0.47, 0.225, 1, { senrin: 8, life: 3.7 }),
  cue(25.35, 0.3, 0.53, 0.15, 0, { rise: 0.8 }),
  cue(25.7, 0.8, 0.51, 0.155, 1, { rise: 0.8 }),
];

interface Particle {
  vx: number;
  vy: number;
  phase: number;
  size: number;
}

interface BurstLayer {
  key: PaletteKey;
  life: number;
  gain: number;
  trail: number;
  spriteSize: number;
  particles: Particle[];
}

interface ChildBurst {
  dx: number;
  dy: number;
  birth: number;
  layer: BurstLayer;
}

interface Shell {
  cue: Cue;
  index: number;
  key: PaletteKey;
  cx: number;
  cy: number;
  radius: number;
  main: BurstLayer;
  inner: BurstLayer;
  children: ChildBurst[];
  crackles: ChildBurst[];
}

interface Star {
  x: number;
  y: number;
  phase: number;
  mag: number;
  size: number;
}

interface Ridge {
  ys: number[];
  dx: number;
}

interface Glint {
  x: number;
  d: number;
  phase: number;
  speed: number;
  len: number;
  thick: number;
  colorKey: PaletteKey | null;
}

interface LightSource {
  x: number;
  key: PaletteKey;
  strength: number;
}

interface LightColor {
  r: number;
  g: number;
  b: number;
}

interface Geometry {
  w: number;
  h: number;
  horizon: number;
  hh: number;
  waterH: number;
  lakeEnd: number;
  spread: number;
  far: Ridge;
  near: Ridge;
  stars: Star[];
  glints: Glint[];
}

type Random = () => number;

function mulberry32(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function gaussian(rng: Random): number {
  const u = Math.max(rng(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * rng());
}

function travelFactor(age: number): number {
  return (1 - Math.exp(-DRAG * Math.max(0, age))) / DRAG;
}

function gravityDrop(gravity: number, age: number): number {
  const a = Math.max(0, age);
  const e = travelFactor(a);
  return (gravity / DRAG) * (a - e);
}

function buildRidge(
  seed: number,
  w: number,
  base: number,
  peakMain: number,
  peakLeft: number,
  rough: number,
): Ridge {
  const rng = mulberry32(seed);
  const octaves = [
    { cell: 0.17, amp: 0.62 },
    { cell: 0.06, amp: 0.34 },
    { cell: 0.018, amp: 0.2 },
  ].map(({ cell, amp }) => {
    const count = Math.ceil(1 / cell) + 4;
    const knots = Array.from({ length: count }, () => rng() * 2 - 1);
    return { cell, amp, knots };
  });

  const dx = 4;
  const count = Math.ceil(w / dx) + 2;
  const ys: number[] = new Array(count);

  for (let i = 0; i < count; i += 1) {
    const x = Math.min(w, i * dx);
    const nx = w > 0 ? x / w : 0;
    let y =
      base -
      peakMain * Math.exp(-Math.pow((nx - 0.81) / 0.17, 2)) -
      peakLeft * Math.exp(-Math.pow((nx - 0.12) / 0.22, 2)) -
      peakMain * 0.34 * Math.exp(-Math.pow((nx - 0.47) / 0.24, 2));

    for (const octave of octaves) {
      const p = nx / octave.cell + 1;
      const k = Math.floor(p);
      const f = p - k;
      const a = octave.knots[k] ?? 0;
      const b = octave.knots[k + 1] ?? a;
      y += (a * (1 - f) + b * f) * octave.amp * rough;
    }
    ys[i] = y;
  }

  return { ys, dx };
}

function ridgeAt(ridge: Ridge, x: number): number {
  const p = clamp(x / ridge.dx, 0, ridge.ys.length - 1);
  const i = Math.floor(p);
  const f = p - i;
  const a = ridge.ys[i] ?? 0;
  const b = ridge.ys[Math.min(i + 1, ridge.ys.length - 1)] ?? a;
  return a + (b - a) * f;
}

function makeParticles(
  rng: Random,
  count: number,
  radius: number,
  speedMin: number,
  speedMax: number,
  sizeMin: number,
  sizeMax: number,
): Particle[] {
  const particles: Particle[] = [];
  const phaseOffset = rng() * TAU;
  for (let i = 0; i < count; i += 1) {
    // Even directions on a sphere, projected to 2D: dense rim, filled centre.
    const z = 1 - (2 * (i + 0.5)) / count;
    const phi = (i + 0.5) * GOLDEN_ANGLE + phaseOffset;
    const rr = Math.sqrt(Math.max(0, 1 - z * z));
    const jitter = clamp(1 + gaussian(rng) * 0.035, 0.82, 1.2);
    const speed = (speedMin + rng() * (speedMax - speedMin)) * jitter;
    const velocity = radius * DRAG * speed;
    particles.push({
      vx: rr * Math.cos(phi) * velocity,
      vy: rr * Math.sin(phi) * velocity,
      phase: rng() * TAU,
      size: sizeMin + rng() * (sizeMax - sizeMin),
    });
  }
  return particles;
}

let spriteCache: Record<PaletteKey, HTMLCanvasElement> | null = null;
let dotCanvasCache: HTMLCanvasElement | null = null;

function buildSprites(): Record<PaletteKey, HTMLCanvasElement> {
  if (spriteCache) return spriteCache;
  const size = 96;
  const half = size / 2;
  const result = {} as Record<PaletteKey, HTMLCanvasElement>;

  (Object.keys(PALETTE) as PaletteKey[]).forEach((key) => {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const color = PALETTE[key];
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, "rgba(255, 250, 240, 1)");
    gradient.addColorStop(0.1, "rgba(255, 248, 236, 0.96)");
    gradient.addColorStop(0.22, rgba(color, 0.88));
    gradient.addColorStop(0.4, rgba(color, 0.46));
    gradient.addColorStop(0.62, rgba(color, 0.17));
    gradient.addColorStop(0.84, rgba(color, 0.045));
    gradient.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    result[key] = canvas;
  });

  spriteCache = result;
  return result;
}

function buildDotCanvas(): HTMLCanvasElement {
  if (dotCanvasCache) return dotCanvasCache;
  const canvas = document.createElement("canvas");
  canvas.width = 4;
  canvas.height = 4;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(150, 180, 255, 0.6)";
    ctx.fillRect(0, 0, 2, 2);
    ctx.fillRect(2, 2, 2, 2);
  }
  dotCanvasCache = canvas;
  return canvas;
}

export interface FireworksEngineOptions {
  mini?: boolean;
}

export class FireworksEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly mini: boolean;
  private readonly skyCanvas: HTMLCanvasElement;
  private readonly skyCtx: CanvasRenderingContext2D;
  private readonly reflCanvas: HTMLCanvasElement;
  private readonly reflCtx: CanvasRenderingContext2D;
  private readonly sprites: Record<PaletteKey, HTMLCanvasElement>;
  private readonly dotCanvas: HTMLCanvasElement;
  private dotPattern: CanvasPattern | null = null;

  private themeKey: ThemeKey = "goldPearl";
  private theme: Theme = getTheme("goldPearl");
  private geo: Geometry | null = null;
  private shells: Shell[] = [];
  private lights: LightSource[] = [];
  private gravity = 40;

  private dpr = 1;
  private w = 0;
  private h = 0;
  private raf = 0;
  private running = false;
  private startTime = 0;

  private resizeObserver: ResizeObserver | null = null;

  constructor(canvas: HTMLCanvasElement, options: FireworksEngineOptions = {}) {
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas 2D is not available.");

    this.canvas = canvas;
    this.ctx = ctx;
    this.mini = Boolean(options.mini);

    this.skyCanvas = document.createElement("canvas");
    const skyCtx = this.skyCanvas.getContext("2d");
    if (!skyCtx) throw new Error("Canvas 2D is not available.");
    this.skyCtx = skyCtx;

    this.reflCanvas = document.createElement("canvas");
    const reflCtx = this.reflCanvas.getContext("2d");
    if (!reflCtx) throw new Error("Canvas 2D is not available.");
    this.reflCtx = reflCtx;

    this.sprites = buildSprites();
    this.dotCanvas = buildDotCanvas();

    this.measure(true);
    this.start();

    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.measure(false));
      this.resizeObserver.observe(canvas);
    }
    window.addEventListener("resize", this.handleWindowResize);
  }

  private handleWindowResize = (): void => {
    // innerHeight feeds the horizon calculation, so recompute even if the
    // canvas box kept the same size.
    this.measure(true);
  };

  private frame = (now: number): void => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.frame);
    if (!this.geo) return;
    if (typeof document !== "undefined" && document.hidden) return;
    const seconds = now / 1000 - this.startTime;
    const t = ((seconds % LOOP_SECONDS) + LOOP_SECONDS) % LOOP_SECONDS;
    this.render(t);
  };

  start(): void {
    if (this.running) return;
    this.running = true;
    this.startTime = performance.now() / 1000;
    this.raf = requestAnimationFrame(this.frame);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  restart(): void {
    this.startTime = performance.now() / 1000;
    if (!this.running) this.start();
    if (this.geo) this.render(0);
  }

  setTheme(key: ThemeKey): void {
    if (key === this.themeKey) return;
    this.themeKey = key;
    this.theme = getTheme(key);
    if (this.w > 0 && this.h > 0) {
      this.geo = this.createGeometry(this.w, this.h);
      this.buildShow();
    }
  }

  destroy(): void {
    this.stop();
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    window.removeEventListener("resize", this.handleWindowResize);
  }

  // ------------------------------------------------------------ layout

  private measure(force: boolean): void {
    if (typeof window === "undefined") return;
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (w < 2 || h < 2) {
      this.geo = null;
      return;
    }
    if (!force && w === this.w && h === this.h && this.geo) return;

    const deviceDpr = window.devicePixelRatio || 1;
    const dpr = Math.min(this.mini ? 1.25 : 1.75, Math.max(1, deviceDpr));

    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);

    this.geo = this.createGeometry(w, h);
    this.gravity = this.geo.horizon * 0.11;

    this.skyCanvas.width = Math.round(w * dpr);
    this.skyCanvas.height = Math.round(this.geo.horizon * dpr);

    const rw = Math.max(64, Math.round(w * 0.38));
    const rh = Math.max(32, Math.round(this.geo.horizon * 0.4));
    this.reflCanvas.width = rw;
    this.reflCanvas.height = rh;

    this.dotPattern = this.skyCtx.createPattern(this.dotCanvas, "repeat");
    this.buildShow();
  }

  private createGeometry(w: number, h: number): Geometry {
    const viewportH = window.innerHeight || h;
    const horizon = Math.max(
      120,
      Math.min(h * 0.6, Math.max(230, viewportH * 0.52)),
    );
    const hh = horizon;
    const waterH = Math.max(70, Math.min(h - horizon, Math.min(horizon * 0.72, 380)));
    const lakeEnd = horizon + waterH;
    const spread = Math.max(120, Math.min(w, horizon * 1.9));
    const rng = mulberry32(0x9e3779b1);

    const far = buildRidge(
      11,
      w,
      horizon - hh * 0.045,
      hh * 0.185,
      hh * 0.085,
      hh * 0.07,
    );
    const near = buildRidge(
      23,
      w,
      horizon + 2,
      hh * 0.085,
      hh * 0.045,
      hh * 0.05,
    );

    const starCount = this.mini ? 84 : 182;
    const stars: Star[] = Array.from({ length: starCount }, () => {
      const mag = Math.pow(rng(), 1.5) * 0.72 + 0.09;
      return {
        x: rng(),
        y: Math.pow(rng(), 0.9) * 0.66,
        phase: rng() * TAU,
        mag,
        size: 0.45 + mag * 1.05,
      };
    });

    const glintCount = this.mini ? 96 : 220;
    const primaries = this.theme.primaries;
    const glints: Glint[] = Array.from({ length: glintCount }, () => ({
      x: rng(),
      d: Math.pow(rng(), 1.2),
      phase: rng() * TAU,
      speed: 0.9 + rng() * 1.9,
      len: 8 + rng() * 44,
      thick: 0.7 + rng() * 1.25,
      colorKey: rng() < 0.36 ? primaries[Math.floor(rng() * primaries.length)] : null,
    }));

    return { w, h, horizon, hh, waterH, lakeEnd, spread, far, near, stars, glints };
  }

  private buildShow(): void {
    const geo = this.geo;
    if (!geo) return;

    const rng = mulberry32(0x51f15e);
    const { w, horizon, spread } = geo;
    const primaries = this.theme.primaries;
    const jewels = this.theme.jewels;
    const miniScale = this.mini ? 0.68 : 1;

    this.shells = SHOW.map((c, index) => {
      const key = primaries[c.tone % primaries.length];
      const radius = c.r * spread;
      const cx = c.x * w;
      const cy = c.y * horizon + (this.mini ? horizon * 0.04 : 0);
      const mainCount = Math.round(
        clamp(radius * 1.02 * miniScale, 52, this.mini ? 112 : 182),
      );
      const innerCount = Math.round(mainCount * 0.55);

      const main: BurstLayer = {
        key,
        life: c.life,
        gain: 0.8,
        trail: 0.36,
        spriteSize: clamp(radius * 0.175, 12, 28),
        particles: makeParticles(rng, mainCount, radius, 1, 1, 0.72, 1.25),
      };
      const inner: BurstLayer = {
        key,
        life: c.life * 0.68,
        gain: 0.32,
        trail: 0.24,
        spriteSize: clamp(radius * 0.135, 10, 21),
        particles: makeParticles(rng, innerCount, radius, 0.45, 0.82, 0.55, 0.95),
      };

      const children: ChildBurst[] = [];
      for (let k = 0; k < c.senrin; k += 1) {
        const angle = rng() * TAU;
        const dist = Math.sqrt(rng()) * radius * 0.5;
        const childRadius = radius * (0.13 + rng() * 0.065);
        const childKey = jewels[(k + index) % jewels.length];
        const childCount = Math.round(clamp(childRadius * 0.95, 12, this.mini ? 16 : 24));
        children.push({
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist,
          birth: 0.3 + rng() * 0.72,
          layer: {
            key: childKey,
            life: 1.95,
            gain: 0.42,
            trail: 0.24,
            spriteSize: clamp(childRadius * 0.19, 6, 12),
            particles: makeParticles(rng, childCount, childRadius, 1, 1, 0.8, 1.18),
          },
        });
      }

      const crackles: ChildBurst[] = [];
      if (c.crackle) {
        const split = 1.05;
        const splitE = travelFactor(split);
        const splitDrop = gravityDrop(this.gravity, split);
        const stride = Math.max(3, Math.round(main.particles.length / 14));
        const crackleRadius = clamp(radius * 0.075, 8, 22);
        for (let i = 0; i < main.particles.length; i += stride) {
          const p = main.particles[i];
          crackles.push({
            dx: p.vx * splitE,
            dy: p.vy * splitE + splitDrop,
            birth: split,
            layer: {
              key: "pearl",
              life: 0.82,
              gain: 0.85,
              trail: 0.15,
              spriteSize: clamp(crackleRadius * 0.3, 6, 10),
              particles: makeParticles(rng, 5, crackleRadius, 1, 1, 0.8, 1.15),
            },
          });
        }
      }

      return {
        cue: c,
        index,
        key,
        cx,
        cy,
        radius,
        main,
        inner,
        children,
        crackles,
      };
    });
  }

  // ------------------------------------------------------------ lighting

  private collectLights(t: number): LightSource[] {
    const geo = this.geo;
    const lights: LightSource[] = [];
    if (!geo) return lights;

    for (const shell of this.shells) {
      const age = t - shell.cue.t;
      if (age <= -shell.cue.rise || age > shell.cue.life + 1.25) continue;

      if (age < 0) {
        lights.push({ x: shell.cx, key: "gold", strength: 0.07 });
        continue;
      }

      let energy: number;
      if (age < shell.cue.life) {
        energy =
          Math.min(1, age / 0.22) *
          Math.pow(Math.max(0, 1 - age / shell.cue.life), 1.25);
      } else {
        const tail = clamp(1 - (age - shell.cue.life) / 1.25, 0, 1);
        energy = 0.32 * tail * tail;
      }

      const strength =
        energy * (1.05 + (shell.radius / (geo.spread * 0.28)) * 0.5);
      if (strength > 0.008) {
        lights.push({ x: shell.cx, key: shell.key, strength });
      }
    }

    return lights;
  }

  private lightAt(x: number): LightColor {
    const geo = this.geo;
    if (!geo) return { r: 0, g: 0, b: 0 };
    const sigma = geo.w * 0.3 + 80;
    let r = 0;
    let g = 0;
    let b = 0;

    for (const light of this.lights) {
      const d = (x - light.x) / sigma;
      if (d > 3 || d < -3) continue;
      const weight = Math.exp(-d * d) * light.strength;
      const color = PALETTE[light.key];
      r += color.f[0] * weight;
      g += color.f[1] * weight;
      b += color.f[2] * weight;
    }

    return {
      r: 1 - Math.exp(-r * 0.85),
      g: 1 - Math.exp(-g * 0.85),
      b: 1 - Math.exp(-b * 0.85),
    };
  }

  // ------------------------------------------------------------ sky pass

  private drawSky(t: number): void {
    const geo = this.geo;
    if (!geo) return;
    const ctx = this.skyCtx;
    const { w, horizon, hh } = geo;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, horizon);

    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, "#01020a");
    sky.addColorStop(0.48, "#030816");
    sky.addColorStop(0.82, "#071329");
    sky.addColorStop(1, "#0b1b35");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon);

    const lowerAir = ctx.createLinearGradient(0, horizon * 0.62, 0, horizon);
    lowerAir.addColorStop(0, "rgba(34, 62, 120, 0)");
    lowerAir.addColorStop(1, "rgba(42, 76, 142, 0.22)");
    ctx.fillStyle = lowerAir;
    ctx.fillRect(0, horizon * 0.62, w, horizon * 0.38);

    ctx.globalCompositeOperation = "lighter";

    // Stars: quiet, slightly cool, each with its own slow breath.
    for (const star of geo.stars) {
      const twinkle = 0.72 + 0.28 * Math.sin(t * 1.6 + star.phase);
      const alpha = clamp(star.mag * twinkle, 0, 1);
      ctx.fillStyle = `rgba(214, 226, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(star.x * w, star.y * horizon, star.size, 0, TAU);
      ctx.fill();
    }

    // Coloured haze rising from the shore around every live burst.
    for (const light of this.lights) {
      const color = PALETTE[light.key];
      const strength = clamp(light.strength, 0, 1.8);
      const cx = light.x;
      const cy = horizon * 0.86;
      const radius = Math.max(w * 0.44, horizon * 1.1);
      const haze = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      haze.addColorStop(0, rgba(color, 0.15 * strength));
      haze.addColorStop(0.42, rgba(color, 0.05 * strength));
      haze.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, w, horizon);
    }

    for (const shell of this.shells) {
      this.drawShell(ctx, shell, t, geo);
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;

    // Mountain silhouettes occlude sparks, then catch rim light.
    this.drawRidge(ctx, geo.far, "#081428", "#030711", "rgba(96, 126, 190, 0.26)", 1.8);
    this.drawRidge(ctx, geo.near, "#050b17", "#010409", "rgba(68, 98, 152, 0.3)", 1.2);
    this.drawPagoda(ctx, geo, hh);
    this.drawRims(ctx, geo);
  }

  private drawShell(
    ctx: CanvasRenderingContext2D,
    shell: Shell,
    t: number,
    geo: Geometry,
  ): void {
    const age = t - shell.cue.t;
    const { rise, life } = shell.cue;

    if (age > -rise && age < 0) {
      this.drawLaunch(ctx, shell, age, geo);
      return;
    }
    if (age <= 0 || age > life + 1.4) return;

    this.drawBurst(ctx, shell.main, shell.cx, shell.cy, age);
    this.drawBurst(ctx, shell.inner, shell.cx, shell.cy, age);

    for (const child of shell.children) {
      const childAge = age - child.birth;
      if (childAge <= 0 || childAge >= child.layer.life) continue;
      const drop = gravityDrop(this.gravity, childAge);
      this.drawBurst(
        ctx,
        child.layer,
        shell.cx + child.dx,
        shell.cy + child.dy + drop,
        childAge,
      );
    }

    for (const crackle of shell.crackles) {
      const childAge = age - crackle.birth;
      if (childAge <= 0 || childAge >= crackle.layer.life) continue;
      const drop = gravityDrop(this.gravity, childAge);
      this.drawBurst(
        ctx,
        crackle.layer,
        shell.cx + crackle.dx,
        shell.cy + crackle.dy + drop,
        childAge,
      );
    }
  }

  private drawLaunch(
    ctx: CanvasRenderingContext2D,
    shell: Shell,
    age: number,
    geo: Geometry,
  ): void {
    const { rise } = shell.cue;
    const sprite = this.sprites.gold;
    const segments = this.mini ? 9 : 13;

    for (let i = 0; i < segments; i += 1) {
      const a = age - i * 0.032;
      const u = clamp((a + rise) / rise, 0, 1);
      if (u <= 0) continue;
      const x =
        shell.cx +
        Math.sin(u * 17 + shell.index) * geo.w * 0.004 * (1 - u);
      const y = shell.cy + (geo.horizon - shell.cy) * Math.pow(1 - u, 2);
      const fade = 1 - i / segments;
      const size = (i === 0 ? 19 : 11) * (0.82 + 0.18 * fade);
      ctx.globalAlpha = clamp(fade * 0.95, 0, 1);
      ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  }

  private drawBurst(
    ctx: CanvasRenderingContext2D,
    layer: BurstLayer,
    cx: number,
    cy: number,
    age: number,
  ): void {
    if (age <= 0 || age >= layer.life) return;
    const geo = this.geo;
    if (!geo) return;

    const fade = Math.pow(
      clamp((layer.life - age) / (layer.life * 0.55), 0, 1),
      1.4,
    );
    const birth = clamp(age / 0.07, 0, 1);
    const e = travelFactor(age);
    const drop = gravityDrop(this.gravity, age);
    const tailAge = Math.max(0, age - layer.trail);
    const eTail = travelFactor(tailAge);
    const dropTail = gravityDrop(this.gravity, tailAge);

    const color = PALETTE[layer.key].rgb;
    const sprite = this.sprites[layer.key];
    const drawTrail = age > 0.07;
    const margin = 44;

    ctx.lineWidth = 1.2;
    ctx.setLineDash([1.4, 2.8]);

    for (const p of layer.particles) {
      const u = age / layer.life;
      const twinkle = Math.max(
        0,
        1 - clamp(u - 0.45, 0, 0.55) * (1 + Math.sin(age * 23 + p.phase)),
      );
      const weight = fade * birth * twinkle * layer.gain;
      if (weight < 0.014) continue;

      const px = cx + p.vx * e;
      const py = cy + p.vy * e + drop;
      if (
        px < -margin ||
        px > geo.w + margin ||
        py < -margin ||
        py > geo.horizon + 110
      ) {
        continue;
      }

      if (drawTrail) {
        const tx = cx + p.vx * eTail;
        const ty = cy + p.vy * eTail + dropTail;
        ctx.strokeStyle = `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${clamp(weight * 0.78, 0, 1)})`;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.stroke();
      }

      const size = layer.spriteSize * p.size;
      ctx.globalAlpha = clamp(weight * 1.85, 0, 1);
      ctx.drawImage(sprite, px - size / 2, py - size / 2, size, size);
    }

    ctx.globalAlpha = 1;
    ctx.setLineDash([]);
  }

  private drawRidge(
    ctx: CanvasRenderingContext2D,
    ridge: Ridge,
    topColor: string,
    bottomColor: string,
    ambientRim: string,
    lineWidth: number,
  ): void {
    const geo = this.geo;
    if (!geo) return;
    const { w, horizon, hh } = geo;

    const path = new Path2D();
    path.moveTo(0, ridgeAt(ridge, 0));
    for (let x = 6; x <= w; x += 6) path.lineTo(x, ridgeAt(ridge, x));
    path.lineTo(w, horizon + 1);
    path.lineTo(0, horizon + 1);
    path.closePath();

    const fill = ctx.createLinearGradient(0, horizon - hh * 0.27, 0, horizon);
    fill.addColorStop(0, topColor);
    fill.addColorStop(1, bottomColor);
    ctx.fillStyle = fill;
    ctx.fill(path);

    // Dot-matrix grain, borrowed from the reference's tiny land cells.
    if (this.dotPattern) {
      ctx.save();
      ctx.clip(path);
      ctx.globalAlpha = this.mini ? 0.16 : 0.22;
      ctx.fillStyle = this.dotPattern;
      ctx.fillRect(0, 0, w, horizon + 2);
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = ambientRim;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(0, ridgeAt(ridge, 0));
    for (let x = 8; x <= w + 8; x += 8) {
      ctx.lineTo(Math.min(w, x), ridgeAt(ridge, Math.min(w, x)));
    }
    ctx.stroke();
  }

  private drawRims(ctx: CanvasRenderingContext2D, geo: Geometry): void {
    if (this.lights.length === 0) return;
    const step = 9;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const layers: Array<{ ridge: Ridge; gain: number }> = [
      { ridge: geo.far, gain: 1 },
      { ridge: geo.near, gain: 0.6 },
    ];

    for (const { ridge, gain } of layers) {
      for (let x = -step; x < geo.w + step; x += step) {
        const mid = x + step / 2;
        const light = this.lightAt(mid);
        const peak = Math.max(light.r, light.g, light.b);
        if (peak < 0.02) continue;
        const brightness = Math.pow(peak, 0.85);

        ctx.beginPath();
        ctx.moveTo(x, ridgeAt(ridge, x));
        ctx.lineTo(x + step + 0.6, ridgeAt(ridge, x + step + 0.6));

        ctx.strokeStyle = rgbaChannels(
          light.r,
          light.g,
          light.b,
          clamp(0.26 * brightness * gain, 0, 1),
        );
        ctx.lineWidth = gain > 0.8 ? 5 : 3.6;
        ctx.stroke();

        ctx.strokeStyle = rgbaChannels(
          light.r,
          light.g,
          light.b,
          clamp(0.94 * brightness * gain, 0, 1),
        );
        ctx.lineWidth = gain > 0.8 ? 1.15 : 0.9;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private drawPagoda(
    ctx: CanvasRenderingContext2D,
    geo: Geometry,
    hh: number,
  ): void {
    const x = geo.w * 0.115;
    const base = ridgeAt(geo.near, x) + hh * 0.006;
    if (base < hh * 0.2) return;

    const light = this.lightAt(x);
    const warm = rgbaChannels(
      0.74 + 0.24 * light.r,
      0.47 + 0.26 * light.g,
      0.25 + 0.24 * light.b,
      0.86,
    );
    const windowGlow = rgbaChannels(
      1,
      0.72 + 0.2 * light.g,
      0.38 + 0.2 * light.b,
      clamp(0.42 + 0.45 * Math.max(light.r, light.g), 0, 0.95),
    );

    const tiers = 6;
    const tierH = (hh * 0.16) / tiers;
    const spire = hh * 0.038;
    const topY = -spire - tiers * tierH;
    const lineWidth = Math.max(1, hh * 0.0032);

    ctx.save();
    ctx.translate(x, base);

    // Base plinth.
    ctx.fillStyle = "#02050b";
    ctx.fillRect(-hh * 0.036, -hh * 0.012, hh * 0.072, hh * 0.014);
    ctx.strokeStyle = warm;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = lineWidth * 0.8;
    ctx.beginPath();
    ctx.moveTo(-hh * 0.036, -hh * 0.012);
    ctx.lineTo(hh * 0.036, -hh * 0.012);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Spire.
    ctx.beginPath();
    ctx.moveTo(0, topY - spire);
    ctx.lineTo(0, topY + tierH * 0.15);
    ctx.strokeStyle = warm;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, topY - spire * 0.7, lineWidth * 1.1, 0, TAU);
    ctx.fillStyle = warm;
    ctx.fill();

    for (let i = 0; i < tiers; i += 1) {
      const y = topY + i * tierH;
      const half = hh * (0.011 + i * 0.0042);
      const lift = tierH * 0.34;

      // Body between roofs.
      ctx.fillStyle = "#02050b";
      ctx.fillRect(-half * 0.52, y, half * 1.04, tierH * 1.12);

      // Wide roof with gently upturned eaves.
      ctx.beginPath();
      ctx.moveTo(-half, y + lift);
      ctx.quadraticCurveTo(-half * 0.44, y + lift * 0.25, -half * 0.26, y);
      ctx.lineTo(half * 0.26, y);
      ctx.quadraticCurveTo(half * 0.44, y + lift * 0.25, half, y + lift);
      ctx.lineTo(half * 0.58, y + lift * 0.92);
      ctx.lineTo(-half * 0.58, y + lift * 0.92);
      ctx.closePath();
      ctx.fillStyle = "#02050b";
      ctx.fill();
      ctx.strokeStyle = warm;
      ctx.lineWidth = lineWidth;
      ctx.stroke();

      // Small lit windows.
      ctx.fillStyle = windowGlow;
      const windows = i < 2 ? 1 : 2;
      for (let k = 0; k < windows; k += 1) {
        const wx = windows === 1 ? -half * 0.09 : (k - 0.5) * half * 0.38 - half * 0.06;
        ctx.fillRect(wx, y + tierH * 0.6, Math.max(1.2, half * 0.16), tierH * 0.3);
      }
    }

    // Lower body to the plinth.
    const lastY = topY + (tiers - 1) * tierH;
    ctx.fillStyle = "#02050b";
    ctx.fillRect(
      -hh * 0.018,
      lastY + tierH * 0.9,
      hh * 0.036,
      Math.max(0, -hh * 0.012 - (lastY + tierH * 0.9)),
    );

    ctx.restore();
  }

  // ------------------------------------------------------------ composite

  private render(t: number): void {
    const geo = this.geo;
    if (!geo) return;

    this.lights = this.collectLights(t);
    this.drawSky(t);
    this.composite(t, geo);
  }

  private composite(t: number, geo: Geometry): void {
    const ctx = this.ctx;
    const { w, h, horizon, waterH } = geo;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#02040a";
    ctx.fillRect(0, 0, w, h);

    ctx.drawImage(
      this.skyCanvas,
      0,
      0,
      this.skyCanvas.width,
      this.skyCanvas.height,
      0,
      0,
      w,
      horizon,
    );

    // Build the reflection at low resolution: flipping it vertically and
    // stretching it back up gives the soft, compressed mirror for free.
    const rw = this.reflCanvas.width;
    const rh = this.reflCanvas.height;
    const rctx = this.reflCtx;
    rctx.setTransform(1, 0, 0, 1, 0, 0);
    rctx.globalAlpha = 1;
    rctx.globalCompositeOperation = "source-over";
    rctx.clearRect(0, 0, rw, rh);
    rctx.save();
    rctx.filter = `blur(${this.mini ? 0.6 : 1.05}px)`;
    rctx.translate(0, rh);
    rctx.scale(1, -1);
    rctx.drawImage(
      this.skyCanvas,
      0,
      0,
      this.skyCanvas.width,
      this.skyCanvas.height,
      0,
      0,
      rw,
      rh,
    );
    rctx.restore();

    const water = ctx.createLinearGradient(0, horizon, 0, horizon + waterH);
    water.addColorStop(0, "#0a1830");
    water.addColorStop(0.5, "#050d1d");
    water.addColorStop(1, "#02050c");
    ctx.fillStyle = water;
    ctx.fillRect(0, horizon, w, waterH);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, horizon + 0.5, w, waterH);
    ctx.clip();

    // Ripple the mirror into horizontal strips that slide with the waves.
    const strips = this.mini ? 22 : Math.max(34, Math.ceil(waterH / 4.5));
    const stripH = waterH / strips;
    for (let i = 0; i < strips; i += 1) {
      const d = (i + 0.5) / strips;
      const destY = horizon + i * stripH;
      const srcY = d * rh * 0.9;
      const srcH = Math.min(rh - srcY, (stripH / waterH) * rh * 0.95);
      if (srcH <= 0) continue;
      const shift =
        Math.sin(d * 14 - t * 2.6) * (1.2 + 6.5 * d) +
        Math.sin(d * 6.5 + t * 1.35 + 1.7) * (1 + 3.4 * d);
      ctx.globalAlpha = 0.7 - 0.3 * d;
      ctx.drawImage(
        this.reflCanvas,
        0,
        srcY,
        rw,
        srcH,
        shift - 8,
        destY,
        w + 16,
        stripH + 0.9,
      );
    }
    ctx.globalAlpha = 1;

    // Shimmer dashes: each one borrows the colour of the light above it.
    ctx.globalCompositeOperation = "lighter";
    for (const glint of geo.glints) {
      const light = this.lightAt(glint.x * w);
      const peak = Math.max(light.r, light.g, light.b);
      const twinkle = 0.55 + 0.45 * Math.sin(t * glint.speed + glint.phase);
      const baseColor = glint.colorKey ? PALETTE[glint.colorKey].f : null;

      let r: number;
      let g: number;
      let b: number;
      let strength: number;

      if (baseColor) {
        const mix = clamp(peak * 0.7, 0, 0.72);
        r = baseColor[0] * (1 - mix) + light.r * mix;
        g = baseColor[1] * (1 - mix) + light.g * mix;
        b = baseColor[2] * (1 - mix) + light.b * mix;
        strength = 0.055 + peak * 0.5;
      } else if (peak > 0.04) {
        r = light.r;
        g = light.g;
        b = light.b;
        strength = 0.035 + peak * 0.95;
      } else {
        r = 0.45;
        g = 0.65;
        b = 0.95;
        strength = 0.035;
      }

      const alpha = clamp(
        strength * (0.36 + 0.64 * twinkle) * (1 - 0.42 * glint.d),
        0,
        1,
      );
      if (alpha < 0.012) continue;

      const len = (glint.len + peak * 24) * (0.8 + 0.35 * twinkle);
      const y = horizon + 4 + glint.d * waterH * 0.92;
      ctx.fillStyle = rgbaChannels(r, g, b, alpha);
      ctx.fillRect(glint.x * w - len / 2, y, len, glint.thick);
    }

    ctx.restore();

    // Let the lake dissolve into the dark below the scene.
    const fadeStart = horizon + waterH * 0.66;
    const fade = ctx.createLinearGradient(0, fadeStart, 0, horizon + waterH);
    fade.addColorStop(0, "rgba(2, 4, 10, 0)");
    fade.addColorStop(1, "rgba(2, 4, 10, 1)");
    ctx.fillStyle = fade;
    ctx.fillRect(0, fadeStart, w, horizon + waterH - fadeStart);
    if (horizon + waterH < h) {
      ctx.fillStyle = "#02040a";
      ctx.fillRect(0, horizon + waterH - 1, w, h - (horizon + waterH) + 1);
    }
  }
}
