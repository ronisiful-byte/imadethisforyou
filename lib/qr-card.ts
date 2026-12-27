import { PALETTE } from "./palette";
import { getTheme } from "./themes";
import type { ThemeKey } from "./types";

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

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((char) => char + char)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const value = Number.parseInt(full, 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function fillSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  spacing: number,
): void {
  const chars = Array.from(text);
  const widths = chars.map((char) => ctx.measureText(char).width);
  const total =
    widths.reduce((sum, width) => sum + width, 0) + spacing * (chars.length - 1);
  let x = centerX - total / 2;
  const previousAlign = ctx.textAlign;
  ctx.textAlign = "left";
  chars.forEach((char, index) => {
    ctx.fillText(char, x, y);
    x += widths[index] + spacing;
  });
  ctx.textAlign = previousAlign;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The QR code image could not be loaded."));
    image.src = src;
  });
}

function drawBurst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  rays: number,
  rng: Random,
): void {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";

  const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 0.7);
  core.addColorStop(0, hexToRgba(color, 0.22));
  core.addColorStop(0.4, hexToRgba(color, 0.07));
  core.addColorStop(1, hexToRgba(color, 0));
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.7, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < rays; i += 1) {
    const angle = (i / rays) * Math.PI * 2 + (rng() - 0.5) * 0.06;
    const length = radius * (0.72 + rng() * 0.28);
    const start = radius * 0.09;
    const x1 = cx + Math.cos(angle) * start;
    const y1 = cy + Math.sin(angle) * start;
    const x2 = cx + Math.cos(angle) * length;
    const y2 = cy + Math.sin(angle) * length;

    const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
    gradient.addColorStop(0, hexToRgba(color, 0.08));
    gradient.addColorStop(0.3, hexToRgba(color, 0.55));
    gradient.addColorStop(0.86, hexToRgba(color, 0.96));
    gradient.addColorStop(1, "#fff8ec");

    ctx.strokeStyle = gradient;
    ctx.shadowColor = color;
    ctx.shadowBlur = 15;
    ctx.lineWidth = 2.1 + rng() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.fillStyle = "#fff8ec";
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(x2, y2, 2.4 + rng() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export interface QrCardOptions {
  qrDataUrl: string;
  themeKey: ThemeKey;
  expiryText: string;
  fileName?: string;
}

/**
 * Draws a 1080 x 1350 invitation card on a canvas and downloads it as a PNG.
 * The card contains the QR code, theme, and show length, but never the letter
 * or either name.
 */
export async function downloadQrCard({
  qrDataUrl,
  themeKey,
  expiryText,
  fileName = "imadethisforyou-qr-card.png",
}: QrCardOptions): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Fall back to the system fonts in the stacks below.
    }
  }

  const [image] = await Promise.all([loadImage(qrDataUrl)]);
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not available.");

  const theme = getTheme(themeKey);
  const swatches = theme.swatches.map((key) => PALETTE[key].hex);
  const rng = mulberry32(0x1a7e5eed);
  const serif = "'Cormorant Garamond', Georgia, serif";
  const sans = "'Manrope', Arial, sans-serif";
  const mono = "'JetBrains Mono', 'Courier New', monospace";

  // Night gradient.
  ctx.fillStyle = "#02040a";
  ctx.fillRect(0, 0, W, H);
  const base = ctx.createLinearGradient(0, 0, 0, H);
  base.addColorStop(0, "#030712");
  base.addColorStop(0.42, "#08142a");
  base.addColorStop(0.78, "#040a17");
  base.addColorStop(1, "#02040a");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);

  const topGlow = ctx.createRadialGradient(760, 190, 0, 760, 190, 760);
  topGlow.addColorStop(0, hexToRgba(theme.glow, 0.26));
  topGlow.addColorStop(0.45, hexToRgba(theme.glow, 0.07));
  topGlow.addColorStop(1, hexToRgba(theme.glow, 0));
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, W, H * 0.7);

  const leftGlow = ctx.createRadialGradient(190, 430, 0, 190, 430, 460);
  leftGlow.addColorStop(0, hexToRgba(swatches[1], 0.16));
  leftGlow.addColorStop(1, hexToRgba(swatches[1], 0));
  ctx.fillStyle = leftGlow;
  ctx.fillRect(0, 0, W, H * 0.7);

  // Stars.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 170; i += 1) {
    const x = rng() * W;
    const y = rng() * H * 0.58;
    const radius = 0.55 + rng() * 1.65;
    const alpha = 0.2 + rng() * 0.6;
    ctx.fillStyle = `rgba(214, 226, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Themed bursts tucked into the corners so the title stays clean.
  drawBurst(ctx, 936, 126, 122, swatches[0], 30, rng);
  drawBurst(ctx, 138, 140, 102, swatches[1], 26, rng);
  drawBurst(ctx, 970, 344, 62, swatches[2], 20, rng);
  drawBurst(ctx, 98, 326, 56, swatches[3], 18, rng);

  // Softer lower half so the QR panel sits on calm water.
  const lowerFade = ctx.createLinearGradient(0, 560, 0, H);
  lowerFade.addColorStop(0, "rgba(2, 4, 10, 0)");
  lowerFade.addColorStop(0.28, "rgba(2, 4, 10, 0.8)");
  lowerFade.addColorStop(1, "rgba(2, 4, 10, 0.98)");
  ctx.fillStyle = lowerFade;
  ctx.fillRect(0, 560, W, H - 560);

  // Inner frame.
  roundRectPath(ctx, 24, 24, W - 48, H - 48, 44);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Eyebrow.
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";
  ctx.fillStyle = swatches[0];
  ctx.font = `600 22px ${mono}`;
  fillSpacedText(ctx, "YOU'RE INVITED", W / 2, 108, 5.5);

  // Title.
  ctx.fillStyle = "#f8efe1";
  ctx.font = `500 90px ${serif}`;
  ctx.fillText("A private", W / 2, 208);

  const titleGradient = ctx.createLinearGradient(150, 0, W - 150, 0);
  titleGradient.addColorStop(0, "#fff5e4");
  titleGradient.addColorStop(0.55, theme.glow);
  titleGradient.addColorStop(1, swatches[1]);
  ctx.fillStyle = titleGradient;
  ctx.font = `italic 500 96px ${serif}`;
  ctx.fillText("fireworks show", W / 2, 308);

  // Subtitle.
  ctx.fillStyle = "rgba(218, 227, 240, 0.8)";
  ctx.font = `300 25px ${sans}`;
  ctx.fillText("Scan to open your letter. It will not wait forever.", W / 2, 362);

  // Thin divider with a tiny spark.
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(168, 392);
  ctx.lineTo(508, 392);
  ctx.moveTo(572, 392);
  ctx.lineTo(912, 392);
  ctx.stroke();
  ctx.fillStyle = swatches[0];
  ctx.beginPath();
  ctx.arc(540, 392, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // QR panel.
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 26;
  roundRectPath(ctx, 160, 420, 760, 758, 46);
  ctx.fillStyle = "#fffaf0";
  ctx.fill();
  ctx.restore();

  ctx.drawImage(image, 230, 468, 620, 620);

  ctx.textAlign = "center";
  ctx.fillStyle = "#050912";
  ctx.font = `600 24px ${sans}`;
  ctx.fillText("Scan to open your letter", W / 2, 1132);

  ctx.fillStyle = hexToRgba(theme.glow, 0.92);
  ctx.font = `500 20px ${mono}`;
  fillSpacedText(
    ctx,
    `${theme.name.toUpperCase()}  ·  ${expiryText.toUpperCase()}`,
    W / 2,
    1222,
    2.8,
  );

  // Footer signature.
  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(72, 1262);
  ctx.lineTo(W - 72, 1262);
  ctx.stroke();

  ctx.fillStyle = "rgba(148, 163, 184, 0.82)";
  ctx.font = `400 22px ${mono}`;
  ctx.textAlign = "left";
  ctx.fillText("© Ronisiful", 72, 1310);
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(148, 163, 184, 0.6)";
  ctx.fillText("imadethisforyou", W - 72, 1310);
  ctx.textAlign = "center";

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error("The QR card could not be exported."));
    }, "image/png");
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}
