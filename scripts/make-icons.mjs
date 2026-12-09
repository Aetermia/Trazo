// Generates the PWA icons (192/512, regular and maskable): warm paper square,
// ink RouteTrace-like polyline, accent dot. Run with: node scripts/make-icons.mjs
import { PNG } from "pngjs";
import { mkdirSync, writeFileSync } from "node:fs";

const PAPER = [244, 239, 230];
const INK = [28, 27, 24];
const ACCENT = [180, 80, 30];
const SIZES = [
  { size: 192, file: "icon-192.png" },
  { size: 512, file: "icon-512.png" },
  { size: 512, file: "icon-512-maskable.png", padRatio: 0.16 },
];

function drawIcon(size, padRatio = 0.08) {
  const png = new PNG({ width: size, height: size });
  const pad = Math.round(size * padRatio);
  const inner = size - pad * 2;

  // background
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (size * y + x) << 2;
      png.data[idx] = PAPER[0];
      png.data[idx + 1] = PAPER[1];
      png.data[idx + 2] = PAPER[2];
      png.data[idx + 3] = 255;
    }
  }

  // simple walking trace: three strokes forming a zigzag, thick ink
  const pts = [
    [0.2, 0.78],
    [0.42, 0.42],
    [0.62, 0.58],
    [0.82, 0.2],
  ].map(([fx, fy]) => [pad + fx * inner, pad + fy * inner]);
  drawPath(png, pts, Math.max(4, Math.round(size * 0.055)), INK);

  // accent dot at the end of the trace
  const [dx, dy] = pts[pts.length - 1];
  const r = Math.max(6, Math.round(size * 0.075));
  drawDisc(png, dx, dy, r, PAPER);
  drawDisc(png, dx, dy, Math.round(r * 0.78), ACCENT);

  return PNG.sync.write(png);
}

function drawPath(png, pts, width, color) {
  for (let i = 0; i < pts.length - 1; i++) {
    drawSegment(png, pts[i], pts[i + 1], width, color);
  }
  // round-ish joints
  for (const [x, y] of pts) {
    drawDisc(png, x, y, width / 2, color);
  }
}

function drawSegment(png, [x1, y1], [x2, y2], width, color) {
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) * 2;
  for (let t = 0; t <= steps; t++) {
    const x = x1 + ((x2 - x1) * t) / steps;
    const y = y1 + ((y2 - y1) * t) / steps;
    drawDisc(png, Math.round(x), Math.round(y), width / 2, color);
  }
}

function drawDisc(png, cx, cy, r, [rr, gg, bb]) {
  const { width } = png;
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if (x < 0 || y < 0 || x >= width || y >= height(png)) continue;
      if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) continue;
      const idx = (width * y + x) << 2;
      png.data[idx] = rr;
      png.data[idx + 1] = gg;
      png.data[idx + 2] = bb;
      png.data[idx + 3] = 255;
    }
  }
}

function height(png) {
  return png.height;
}

mkdirSync("public", { recursive: true });
for (const { size, file, padRatio } of SIZES) {
  writeFileSync(`public/${file}`, drawIcon(size, padRatio));
  console.log(`wrote public/${file}`);
}
