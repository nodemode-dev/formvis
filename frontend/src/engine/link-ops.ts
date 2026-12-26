import { mapPath, type VectorPath } from './paths';
import type { Project } from './project';
import { restackSoon, type SmartObjectHost } from './smart-object-ops';
import { ctxOf, createSurface, type Raster, type Surface } from './surface';
import { docTransform, type ID, type Layer, type Rect, type ShapeStyle, type SmartOriginal } from './types';
import { applyMat, placement, setMat } from './geometry';

export interface LinkHost { smart: SmartObjectHost; renderShape(path: VectorPath, style: ShapeStyle): { raster: Raster; x: number; y: number } | null }
/** What another Form app sent back for a layer: its pixels, the SVG they were drawn from, and the one shape that SVG is, when it is one. */
export interface LinkReturn { raster: Raster; svg?: SmartOriginal | null; shape?: { path: VectorPath; style: ShapeStyle } | null }

/** The document pixels a layer covers, whole pixels, turned and scaled as it is placed. */
export function linkFrame(l: Layer): Rect | null {
  const r = l.raster;
  if (!r) return null;
  const m = placement(l.transform, r.width, r.height), c = [[0, 0], [r.width, 0], [r.width, r.height], [0, r.height]].map(([x, y]) => applyMat(m, x, y));
  const near = (v: number): number => (Math.abs(v - Math.round(v)) < 1e-6 ? Math.round(v) : v);
  const x = Math.floor(near(Math.min(...c.map((p) => p.x)))), y = Math.floor(near(Math.min(...c.map((p) => p.y))));
  return { x, y, w: Math.max(1, Math.ceil(near(Math.max(...c.map((p) => p.x)))) - x), h: Math.max(1, Math.ceil(near(Math.max(...c.map((p) => p.y)))) - y) };
}

/** Whether a layer's contents can go out and come back into the same layer. */
export const linkable = (l: Layer): boolean => !!l.raster && !l.isGroup && !l.adjustment && !l.video && !l.fillContent && !l.relight && !l.tiled;

/** A layer's own pixels as they sit in `frame`, without its mask, effects, opacity or blend mode, which stay with the layer. */
export function linkPixels(l: Layer, frame: Rect): Surface {
  const s = createSurface(frame.w, frame.h), r = l.raster;
  if (r) {
    const c = ctxOf(s), m = placement(l.transform, r.width, r.height);
    c.imageSmoothingQuality = 'high';
    setMat(c, [m[0], m[1], m[2], m[3], m[4] - frame.x, m[5] - frame.y]);
    c.drawImage(r.canvas as CanvasImageSource, 0, 0);
  }
  return s;
}

/** Puts what came back in place of layer `id`'s contents as one undo step, whichever document is in view: a smart
 *  object takes it as new contents with its filters run again; a shape layer stays a shape when one shape came back;
 *  any other layer takes the pixels about its centre. Its name, mask, effects, opacity and blend mode stay. */
export function replaceFromLink(host: LinkHost, p: Project, id: ID, got: LinkReturn, name: string): boolean {
  const l = p.layer(id);
  if (!l || !linkable(l)) return false;
  if (l.locks?.all || l.locks?.pixels) { host.smart.notice(`${l.name} is locked: unlock it, then replace it.`); return false; }
  if (p === host.smart.current) host.smart.settle();
  if (l.smart) return restackSoon(host.smart, p, id, got.raster, null, name, null, { stack: null, nested: null, link: null, original: got.svg ?? null, art: null });
  const frame = linkFrame(l);
  if (!frame) return false;
  const x = frame.x + Math.round((frame.w - got.raster.width) / 2), y = frame.y + Math.round((frame.h - got.raster.height) / 2);
  const mask = l.mask && !l.mask.placement ? { ...l.mask, placement: l.transform } : l.mask, made = { text: null, vector: null, smart: null, extrude3d: undefined, generation: undefined, shape: null, mask };
  if (l.vector && got.shape) {
    const path = mapPath(got.shape.path, (q) => ({ x: q.x + x, y: q.y + y })), look = got.shape.style, r = host.renderShape(path, look);
    if (r) {
      return host.smart.editOn(p, name, () => {
        p.updateLayer(id, { ...made, raster: r.raster, transform: { ...docTransform(r.raster.width, r.raster.height), x: r.x, y: r.y },
          vector: { path, fill: look.fill, stroke: look.stroke, ...(look.gradient ? { gradient: look.gradient } : {}), origin: { x: r.x, y: r.y } } });
      });
    }
  }
  return host.smart.editOn(p, name, () => {
    p.updateLayer(id, { ...made, raster: got.raster, transform: { ...docTransform(got.raster.width, got.raster.height), x, y }, ...(got.svg ? { smart: { source: got.raster, filters: [], original: got.svg } } : {}) });
  });
}
