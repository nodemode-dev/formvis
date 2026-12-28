import { applyMat, matScale, mul, placement, translation, type Mat } from '../engine/geometry';
import { mapPath, pathBounds, type VectorPath } from '../engine/paths';
import { ctxOf, createSurface, type Engine, type Layer, type Rect, type Surface, type VectorLayer } from '../engine';
import type { RGB, ShapeGradient } from '../engine/types';

const num = (n: number): string => String(Math.round(n * 1000) / 1000);
const hex = (c: RGB): string => `#${[c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`).replace(/[^\t\n\r\x20-\uD7FF\uE000-\uFFFD]/g, '');
const alpha = (name: string, v: number | undefined): string => (v !== undefined && v < 1 ? ` ${name}="${num(Math.max(0, v))}"` : '');
const shown = (mode: string): string => (/^(multiply|screen|overlay|darken|lighten|color-dodge|color-burn|hard-light|soft-light|difference|exclusion|hue|saturation|color|luminosity)$/.test(mode) ? mode : '');

export function pathD(path: VectorPath): string {
  let d = '';
  for (const { anchors: a, closed } of path.subpaths) {
    if (!a.length) continue;
    const seg = (f: typeof a[number], t: typeof a[number]): string => (f.outX === f.x && f.outY === f.y && t.inX === t.x && t.inY === t.y
      ? `L${num(t.x)} ${num(t.y)}` : `C${num(f.outX)} ${num(f.outY)} ${num(t.inX)} ${num(t.inY)} ${num(t.x)} ${num(t.y)}`);
    d += `M${num(a[0].x)} ${num(a[0].y)}`;
    for (let i = 1; i < a.length; i++) d += seg(a[i - 1], a[i]);
    if (closed && a.length > 1) d += `${seg(a[a.length - 1], a[0])}Z`;
  }
  return d;
}

/** Whether a shape layer says everything about how it looks in SVG's own terms: no pattern, sweep gradient, inside or
 *  outside stroke, path operation, mask, effect or clipping. Anything else travels as its picture. */
export function plainShape(l: Layer): l is Layer & { vector: VectorLayer } {
  const v = l.vector, s = v?.stroke;
  return !!v && !!l.raster && !v.pattern && v.gradient?.type !== 'angle' && !s?.gradient && !s?.pattern && (!s?.align || s.align === 'center')
    && !s?.dashes?.length && v.path.subpaths.every((p) => !p.op || p.op === 'combine') && !l.mask && !l.vectorMask && !l.effects && !l.clipId && !l.blendIf && (l.fill ?? 1) === 1;
}

function gradientSvg(id: string, g: ShapeGradient, b: Rect, m: Mat): string {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, a = (g.angle * Math.PI) / 180;
  const stops = [...g.stops].sort((p, q) => p.at - q.at).map((s) => `<stop offset="${num(s.at)}" stop-color="${hex(s.color)}"${alpha('stop-opacity', s.alpha)}/>`).join('');
  const at = `id="${id}" gradientUnits="userSpaceOnUse" gradientTransform="matrix(${m.map(num).join(' ')})"`;
  if (g.type === 'radial') return `<radialGradient ${at} cx="${num(cx)}" cy="${num(cy)}" r="${num(Math.max(1, Math.hypot(b.w, b.h) / 2))}">${stops}</radialGradient>`;
  const half = (Math.abs(Math.cos(a)) * b.w + Math.abs(Math.sin(a)) * b.h) / 2 || 1, dx = Math.cos(a) * half, dy = Math.sin(a) * half;
  return `<linearGradient ${at} x1="${num(cx - dx)}" y1="${num(cy - dy)}" x2="${num(cx + dx)}" y2="${num(cy + dy)}">${stops}</linearGradient>`;
}

function shapeSvg(l: Layer & { vector: VectorLayer }, frame: Rect, defs: string[], look: string): string {
  const v = l.vector, r = l.raster!, m = mul(translation(-frame.x, -frame.y), mul(placement(l.transform, r.width, r.height), translation(-v.origin.x, -v.origin.y)));
  const path = mapPath(v.path, (p) => applyMat(m, p.x, p.y)), s = v.stroke, box = pathBounds(v.path);
  let fill = v.fill ? hex(v.fill) : 'none';
  if (v.gradient && box) { const id = `g${defs.length + 1}`; defs.push(gradientSvg(id, v.gradient, box, m)); fill = `url(#${id})`; }
  const w = s ? s.width * matScale(m) : 0, dash = s?.dash === 'dashed' ? `${num(4 * w)} ${num(2 * w)}` : s?.dash === 'dotted' ? `0.001 ${num(2 * w)}` : '';
  const stroke = s && w > 0 ? ` stroke="${hex(s.color)}" stroke-width="${num(w)}" stroke-linejoin="${s.join ?? 'round'}" stroke-linecap="${s.cap ?? (s.dash === 'dashed' ? 'butt' : 'round')}"${s.join === 'miter' && s.miter ? ` stroke-miterlimit="${num(s.miter)}"` : ''}${alpha('stroke-opacity', s.opacity)}${dash ? ` stroke-dasharray="${dash}"` : ''}` : '';
  return `<path id="${esc(l.name)}" d="${pathD(path)}" fill="${fill}"${path.evenOdd ? ' fill-rule="evenodd"' : ''}${stroke}${look}/>`;
}

const wrap = (w: number, h: number, defs: string[], body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${num(w)}" height="${num(h)}" viewBox="0 0 ${num(w)} ${num(h)}">${defs.length ? `<defs>${defs.join('')}</defs>` : ''}${body}</svg>`;

export async function pngData(s: Surface): Promise<string> {
  const blob = 'convertToBlob' in s ? await s.convertToBlob({ type: 'image/png' }) : await new Promise<Blob>((ok, no) => (s as HTMLCanvasElement).toBlob((b) => (b ? ok(b) : no(new Error('png'))), 'image/png'));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** One shape layer as an SVG the size of `frame` (document pixels), without the layer's own opacity and blend mode. */
export function layerSvg(l: Layer & { vector: VectorLayer }, frame: Rect): string {
  const defs: string[] = [], body = shapeSvg(l, frame, defs, '');
  return wrap(frame.w, frame.h, defs, body);
}

/** Whether the whole document is drawn by plain shapes, so an SVG of it carries no pixels. */
export function allShapes(e: Engine): boolean {
  const p = e.current;
  if (!p) return false;
  const byId = new Map(p.doc.layers.map((l) => [l.id, l]));
  const hidden = (l: Layer): boolean => !l.visible || (!!l.parentId && !!byId.get(l.parentId) && hidden(byId.get(l.parentId) as Layer));
  const seen = p.doc.layers.filter((l) => !hidden(l));
  return seen.some((l) => plainShape(l)) && seen.every((l) => (l.isGroup ? !l.mask && !l.vectorMask && !l.effects && !l.artboard && !l.frame : plainShape(l)));
}

/** The document as one SVG: plain shapes as paths, folders as groups, everything else as embedded pictures in its
 *  place. A document with adjustment layers, clipped layers or masked folders becomes one picture of how it looks. */
export async function documentSvg(e: Engine): Promise<string> {
  const p = e.current;
  if (!p) throw new Error('No document is open.');
  const { width: W, height: H } = p.doc, defs: string[] = [], frame = { x: 0, y: 0, w: W, h: H };
  const picture = async (s: Surface, look: string, name: string): Promise<string> => `<image id="${esc(name)}" x="0" y="0" width="${W}" height="${H}"${look} xlink:href="data:image/png;base64,${await pngData(s)}"/>`;
  const layers = p.doc.layers.filter((l) => l.visible);
  if (layers.some((l) => l.adjustment || l.clipId || l.relight || (l.isGroup && (l.mask || l.vectorMask || l.effects || l.artboard || l.frame)))) {
    const flat = e.flattened(), s = createSurface(W, H);
    if (flat) ctxOf(s).drawImage(flat as CanvasImageSource, 0, 0);
    return wrap(W, H, [], await picture(s, '', p.name));
  }
  const draw = async (parent: string | null): Promise<string> => {
    let out = '';
    for (const l of layers.filter((x) => (x.parentId ?? null) === parent)) {
      const mode = shown(l.blend), look = `${alpha('opacity', l.opacity)}${mode ? ` style="mix-blend-mode:${mode}"` : ''}`;
      if (l.isGroup) out += `<g id="${esc(l.name)}"${look}>${await draw(l.id)}</g>`;
      else if (plainShape(l)) out += shapeSvg(l, frame, defs, look);
      else if (l.raster) out += await picture(e.renderLayerAlone(l.id), look, l.name);
    }
    return out;
  };
  const body = await draw(null);
  return wrap(W, H, defs, body);
}
