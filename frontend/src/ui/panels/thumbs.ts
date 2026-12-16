import { contourCurve, patternById } from '../../engine';

const tok = (name: string, d: string): string => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || d;

/** A contour's curve in a small square (issue #59): input across, output up, in the theme's text colour. */
export function contourThumb(id: string, g: CanvasRenderingContext2D, w: number, h: number): void {
  const f = contourCurve(id), pad = Math.max(2, Math.round(w * 0.12));
  g.strokeStyle = tok('--text-primary', '#f7f7f7');
  g.lineWidth = Math.max(1, w / 16);
  g.beginPath();
  for (let i = 0; i <= 32; i++) {
    const t = i / 32, v = Math.min(1, Math.max(0, f ? f(t) : t)), x = pad + t * (w - pad * 2), y = h - pad - v * (h - pad * 2);
    if (i) g.lineTo(x, y); else g.moveTo(x, y);
  }
  g.stroke();
}

/** A pattern tiled into a small square at its own scale, shrunk when a tile is larger than the square. */
export function patternThumb(id: string, g: CanvasRenderingContext2D, w: number, h: number): void {
  const p = patternById(id);
  if (!p) {
    g.strokeStyle = tok('--text-muted', '#888');
    g.lineWidth = Math.max(1, w / 16);
    g.beginPath(); g.moveTo(w * 0.25, h * 0.25); g.lineTo(w * 0.75, h * 0.75); g.moveTo(w * 0.75, h * 0.25); g.lineTo(w * 0.25, h * 0.75); g.stroke();
    return;
  }
  const s = p.surface as CanvasImageSource & { width: number; height: number }, k = Math.min(1, w / Math.max(1, s.width), h / Math.max(1, s.height));
  for (let y = 0; y < h; y += s.height * k) for (let x = 0; x < w; x += s.width * k) g.drawImage(s, x, y, s.width * k, s.height * k);
}
