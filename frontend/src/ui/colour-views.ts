import type { RGB } from '../engine/types';

/** The Color panel's views (issue #55, after Photoshop's Color panel and Krita's Advanced Color Selector): what the
 *  field and strip show, and which sliders sit under them. Pure: colour models, painting into a 2D context, and the
 *  pointer's place read back as a colour. The panel (swatches.ts) owns the DOM. */
export type FieldView = 'hue' | 'brightness' | 'wheel';
export type SliderSet = 'gray' | 'rgb' | 'hsb' | 'cmyk' | 'lab' | 'web';
export const FIELD_VIEWS: ReadonlyArray<readonly [FieldView, string]> = [['hue', 'Hue Cube'], ['brightness', 'Brightness Cube'], ['wheel', 'Color Wheel']];
export const SLIDER_SETS: ReadonlyArray<readonly [SliderSet, string]> = [['gray', 'Grayscale Slider'], ['rgb', 'RGB Sliders'], ['hsb', 'HSB Sliders'], ['cmyk', 'CMYK Sliders'], ['lab', 'Lab Sliders'], ['web', 'Web Color Sliders']];
export type HSV = [number, number, number];

export interface Channel { label: string; name: string; min: number; max: number; step: number }
export const CHANNELS: Record<Exclude<SliderSet, 'hsb'>, Channel[]> = {
  gray: [{ label: 'K', name: 'Black', min: 0, max: 100, step: 1 }],
  rgb: [{ label: 'R', name: 'Red', min: 0, max: 255, step: 1 }, { label: 'G', name: 'Green', min: 0, max: 255, step: 1 }, { label: 'B', name: 'Blue', min: 0, max: 255, step: 1 }],
  cmyk: [{ label: 'C', name: 'Cyan', min: 0, max: 100, step: 1 }, { label: 'M', name: 'Magenta', min: 0, max: 100, step: 1 }, { label: 'Y', name: 'Yellow', min: 0, max: 100, step: 1 }, { label: 'K', name: 'Black', min: 0, max: 100, step: 1 }],
  lab: [{ label: 'L', name: 'Lightness', min: 0, max: 100, step: 1 }, { label: 'a', name: 'a (green to red)', min: -128, max: 127, step: 1 }, { label: 'b', name: 'b (blue to yellow)', min: -128, max: 127, step: 1 }],
  web: [{ label: 'R', name: 'Red', min: 0, max: 255, step: 51 }, { label: 'G', name: 'Green', min: 0, max: 255, step: 51 }, { label: 'B', name: 'Blue', min: 0, max: 255, step: 51 }],
};

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
const byte = (v: number): number => Math.round(clamp(v, 0, 255));

export function toHsv(c: RGB): HSV {
  const r = c.r / 255, g = c.g / 255, b = c.b / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [((h * 60) + 360) % 360, mx ? d / mx : 0, mx];
}
export function fromHsv(h: number, s: number, v: number): RGB {
  const f = (n: number): number => { const k = (n + h / 60) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255); };
  return { r: f(5), g: f(3), b: f(1) };
}
export const hexOf = (c: RGB): string => `#${[c.r, c.g, c.b].map((v) => byte(v).toString(16).padStart(2, '0')).join('')}`;

const lin = (v: number): number => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const unlin = (c: number): number => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.max(0, c) ** (1 / 2.4) - 0.055);
const WHITE = [0.95047, 1, 1.08883];
const fLab = (t: number): number => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
const fInv = (t: number): number => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27));

/** sRGB to CIE Lab (D65). */
export function toLab(c: RGB): [number, number, number] {
  const r = lin(c.r), g = lin(c.g), b = lin(c.b);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / WHITE[0], y = (0.2126 * r + 0.7152 * g + 0.0722 * b) / WHITE[1], z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / WHITE[2];
  const fx = fLab(x), fy = fLab(y), fz = fLab(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
export function fromLab(L: number, a: number, bb: number): RGB {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - bb / 200;
  const x = fInv(fx) * WHITE[0], y = (L > 8 ? fy ** 3 : L / (24389 / 27)) * WHITE[1], z = fInv(fz) * WHITE[2];
  const r = 3.2406 * x - 1.5372 * y - 0.4986 * z, g = -0.9689 * x + 1.8758 * y + 0.0415 * z, b = 0.0557 * x - 0.204 * y + 1.057 * z;
  return { r: byte(unlin(r)), g: byte(unlin(g)), b: byte(unlin(b)) };
}

/** The values a slider set shows for `c` (HSB is the panel's own, which keeps the hue of a grey). */
export function readChannels(set: Exclude<SliderSet, 'hsb'>, c: RGB): number[] {
  if (set === 'gray') return [Math.round((1 - (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255) * 100)];
  if (set === 'rgb') return [c.r, c.g, c.b].map(byte);
  if (set === 'web') return [c.r, c.g, c.b].map((v) => Math.round(byte(v) / 51) * 51);
  if (set === 'cmyk') {
    const r = c.r / 255, g = c.g / 255, b = c.b / 255, k = 1 - Math.max(r, g, b);
    if (k >= 1) return [0, 0, 0, 100];
    return [(1 - r - k) / (1 - k), (1 - g - k) / (1 - k), (1 - b - k) / (1 - k), k].map((v) => Math.round(v * 100));
  }
  return toLab(c).map((v) => Math.round(v));
}
/** The colour a slider set's values make. */
export function writeChannels(set: Exclude<SliderSet, 'hsb'>, v: number[]): RGB {
  if (set === 'gray') { const g = byte(255 * (1 - clamp(v[0], 0, 100) / 100)); return { r: g, g, b: g }; }
  if (set === 'rgb') return { r: byte(v[0]), g: byte(v[1]), b: byte(v[2]) };
  if (set === 'web') { const w = (x: number): number => Math.round(clamp(x, 0, 255) / 51) * 51; return { r: w(v[0]), g: w(v[1]), b: w(v[2]) }; }
  if (set === 'cmyk') { const k = clamp(v[3], 0, 100) / 100, ch = (x: number): number => byte(255 * (1 - clamp(x, 0, 100) / 100) * (1 - k)); return { r: ch(v[0]), g: ch(v[1]), b: ch(v[2]) }; }
  return fromLab(clamp(v[0], 0, 100), clamp(v[1], -128, 127), clamp(v[2], -128, 127));
}
/** A slider's track: the colours along it with the others held, as a CSS gradient. */
export function trackOf(set: Exclude<SliderSet, 'hsb'>, v: number[], i: number): string {
  const ch = CHANNELS[set][i], stops: string[] = [];
  for (let k = 0; k <= 6; k++) { const w = [...v]; w[i] = ch.min + ((ch.max - ch.min) * k) / 6; stops.push(hexOf(writeChannels(set, w))); }
  return `linear-gradient(to right, ${stops.join(', ')})`;
}

/** The wheel's parts in canvas pixels: centre, outer and inner radius of the hue ring, the triangle's radius. */
function wheelGeometry(W: number, H: number): { cx: number; cy: number; R: number; ring: number; tri: number } {
  const R = Math.max(4, Math.min(W, H) / 2 - 2), ring = R * 0.8;
  return { cx: W / 2, cy: H / 2, R, ring, tri: ring - Math.max(3, R * 0.04) };
}
/** The triangle's corners for hue `h`: the pure hue, white, black (it turns with the hue, as Krita's and GIMP's do). */
function corners(h: number, g: ReturnType<typeof wheelGeometry>): { hue: [number, number]; white: [number, number]; black: [number, number] } {
  const a = (-h * Math.PI) / 180, at = (t: number): [number, number] => [g.cx + g.tri * Math.cos(t), g.cy + g.tri * Math.sin(t)];
  return { hue: at(a), white: at(a + (2 * Math.PI) / 3), black: at(a - (2 * Math.PI) / 3) };
}
/** A point in the triangle as saturation and brightness: P = black + v (white - black) + v s (hue - white). */
function triangleSv(x: number, y: number, c: ReturnType<typeof corners>): [number, number] {
  const ux = c.white[0] - c.black[0], uy = c.white[1] - c.black[1], wx = c.hue[0] - c.white[0], wy = c.hue[1] - c.white[1];
  const px = x - c.black[0], py = y - c.black[1], det = ux * wy - uy * wx;
  if (!det) return [0, 0];
  let a = (px * wy - py * wx) / det, b = (ux * py - uy * px) / det;
  a = clamp(a, 0, 1); b = clamp(b, 0, a);
  return [a ? b / a : 0, a];
}

let triCache: { key: string; img: ImageData } | null = null;

/** Paints the field for `view` at `hsv`, with its marker. */
export function paintField(view: FieldView, g: CanvasRenderingContext2D, W: number, H: number, hsv: HSV, dpr: number): void {
  const [h, s, v] = hsv;
  g.clearRect(0, 0, W, H);
  if (view === 'hue') {
    g.fillStyle = hexOf(fromHsv(h, 1, 1)); g.fillRect(0, 0, W, H);
    const white = g.createLinearGradient(0, 0, W, 0); white.addColorStop(0, '#ffffff'); white.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = white; g.fillRect(0, 0, W, H);
    const black = g.createLinearGradient(0, 0, 0, H); black.addColorStop(0, 'rgba(0,0,0,0)'); black.addColorStop(1, '#000000');
    g.fillStyle = black; g.fillRect(0, 0, W, H);
    ring(g, s * W, (1 - v) * H, v > 0.5 ? '#000000' : '#ffffff', dpr);
    return;
  }
  if (view === 'brightness') {
    const across = g.createLinearGradient(0, 0, W, 0);
    for (let i = 0; i <= 6; i++) across.addColorStop(i / 6, hexOf(fromHsv((i * 60) % 360 || (i ? 359.99 : 0), 1, v)));
    g.fillStyle = across; g.fillRect(0, 0, W, H);
    const grey = byte(v * 255), down = g.createLinearGradient(0, 0, 0, H);
    down.addColorStop(0, `rgba(${grey},${grey},${grey},0)`); down.addColorStop(1, `rgb(${grey},${grey},${grey})`);
    g.fillStyle = down; g.fillRect(0, 0, W, H);
    ring(g, (h / 360) * W, (1 - s) * H, v > 0.5 ? '#000000' : '#ffffff', dpr);
    return;
  }
  const geo = wheelGeometry(W, H), c = corners(h, geo);
  const key = `${Math.round(h * 10)}:${W}x${H}`;
  if (triCache?.key !== key) {
    const img = g.createImageData(W, H), dd = img.data, x0 = Math.floor(Math.min(c.hue[0], c.white[0], c.black[0])), x1 = Math.ceil(Math.max(c.hue[0], c.white[0], c.black[0]));
    const y0 = Math.floor(Math.min(c.hue[1], c.white[1], c.black[1])), y1 = Math.ceil(Math.max(c.hue[1], c.white[1], c.black[1]));
    const inside = (x: number, y: number): boolean => {
      const sgn = (p: [number, number], q: [number, number]): number => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
      const d1 = sgn(c.hue, c.white), d2 = sgn(c.white, c.black), d3 = sgn(c.black, c.hue);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    };
    for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) {
      for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
        if (!inside(x + 0.5, y + 0.5)) continue;
        const [ss, vv] = triangleSv(x + 0.5, y + 0.5, c), col = fromHsv(h, ss, vv), o = (y * W + x) * 4;
        dd[o] = col.r; dd[o + 1] = col.g; dd[o + 2] = col.b; dd[o + 3] = 255;
      }
    }
    triCache = { key, img };
  }
  // The triangle first (putImageData replaces what is under it), then the ring over the corners of its box.
  const bx = Math.max(0, Math.floor(geo.cx - geo.tri) - 1), by = Math.max(0, Math.floor(geo.cy - geo.tri) - 1);
  g.putImageData(triCache.img, 0, 0, bx, by, Math.min(W - bx, Math.ceil(geo.tri * 2) + 3), Math.min(H - by, Math.ceil(geo.tri * 2) + 3));
  for (let d = 0; d < 360; d += 1) {
    const a0 = (-(d + 1.5) * Math.PI) / 180, a1 = (-(d - 0.5) * Math.PI) / 180;
    g.beginPath(); g.arc(geo.cx, geo.cy, geo.R, a0, a1); g.arc(geo.cx, geo.cy, geo.ring, a1, a0, true); g.closePath();
    g.fillStyle = hexOf(fromHsv(d, 1, 1)); g.fill();
  }
  const ha = (-h * Math.PI) / 180;
  g.strokeStyle = '#ffffff'; g.lineWidth = 2 * dpr;
  g.beginPath(); g.moveTo(geo.cx + geo.ring * Math.cos(ha), geo.cy + geo.ring * Math.sin(ha)); g.lineTo(geo.cx + geo.R * Math.cos(ha), geo.cy + geo.R * Math.sin(ha)); g.stroke();
  const px = c.black[0] + v * (c.white[0] - c.black[0]) + v * s * (c.hue[0] - c.white[0]), py = c.black[1] + v * (c.white[1] - c.black[1]) + v * s * (c.hue[1] - c.white[1]);
  ring(g, px, py, v > 0.5 ? '#000000' : '#ffffff', dpr);
}

function ring(g: CanvasRenderingContext2D, x: number, y: number, color: string, dpr: number): void {
  g.strokeStyle = color; g.lineWidth = 1.5 * dpr;
  g.beginPath(); g.arc(x, y, 5 * dpr, 0, Math.PI * 2); g.stroke();
}

/** Paints the strip beside a cube: the hue (Hue Cube) or the brightness (Brightness Cube), with its marker. */
export function paintStrip(view: FieldView, g: CanvasRenderingContext2D, W: number, H: number, hsv: HSV, dpr: number): void {
  const [h, s] = hsv, grad = g.createLinearGradient(0, 0, 0, H);
  if (view === 'brightness') { grad.addColorStop(0, hexOf(fromHsv(h, s, 1))); grad.addColorStop(1, '#000000'); }
  else for (let i = 0; i <= 6; i++) grad.addColorStop(i / 6, hexOf(fromHsv((i * 60) % 360, 1, 1)));
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  const at = view === 'brightness' ? (1 - hsv[2]) * H : (h / 360) * H;
  g.fillStyle = '#ffffff'; g.fillRect(0, at - dpr, W, 2 * dpr);
}

/** Which part of the field a press starts on: the wheel's ring turns the hue, anything else sets the other two. */
export function fieldPart(view: FieldView, x: number, y: number, W: number, H: number): 'ring' | 'area' {
  if (view !== 'wheel') return 'area';
  const geo = wheelGeometry(W, H);
  return Math.hypot(x - geo.cx, y - geo.cy) >= geo.ring - 1 ? 'ring' : 'area';
}
/** The colour at (x, y) of the field, as HSV, for the part a press began on. Positions are in the field's own pixels. */
export function pickField(view: FieldView, part: 'ring' | 'area', x: number, y: number, W: number, H: number, hsv: HSV): HSV {
  const [h, s, v] = hsv, fx = clamp(x / W, 0, 1), fy = clamp(y / H, 0, 1);
  if (view === 'hue') return [h, fx, 1 - fy];
  if (view === 'brightness') return [Math.min(359.99, fx * 360), 1 - fy, v];
  const geo = wheelGeometry(W, H);
  if (part === 'ring') return [((-Math.atan2(y - geo.cy, x - geo.cx) * 180) / Math.PI + 360) % 360, s, v];
  const [ss, vv] = triangleSv(x, y, corners(h, geo));
  return [h, ss, vv];
}
/** The strip's value at height `fy` (0 top, 1 bottom). */
export function pickStrip(view: FieldView, fy: number, hsv: HSV): HSV {
  const t = clamp(fy, 0, 1);
  return view === 'brightness' ? [hsv[0], hsv[1], 1 - t] : [t * 359.99, hsv[1], hsv[2]];
}
