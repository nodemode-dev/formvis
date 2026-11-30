import type { Engine } from './index';
import type { Doc, ID, Layer } from './types';
import { Raster, type Surface } from './surface';
import { Renderer, renderDoc } from './renderer';
import { footageFrame, footagePixels } from './video-ops';

export const MAX_TASK_FRAMES = 257;

export interface VideoSource { layerId: ID; name: string; start: number; frames: Raster[]; original: Raster[]; available: number; fps: number }

export function compositeWithout(doc: Doc, id: ID): Surface {
  return renderDoc(new Renderer(), { ...doc, layers: doc.layers.map((l) => (l.id === id ? { ...l, visible: false } : l)) });
}

export function isPaintLayer(l: Layer): boolean {
  return !!l.raster && !l.video && !l.isGroup && !l.adjustment && !l.text && !l.vector && !l.smart;
}

export function strokesCandidates(e: Engine): Layer[] {
  const p = e.current, a = p?.activeLayer;
  if (!p || !a) return [];
  const at = p.doc.layers.findIndex((l) => l.id === a.id);
  return p.doc.layers.filter((l, i) => i > at && isPaintLayer(l)).reverse();
}

export function defaultStrokes(e: Engine): ID | null {
  return strokesCandidates(e).find((l) => l.visible)?.id ?? null;
}

export function eightKPlusOne(n: number): number { return n < 1 ? 0 : Math.floor((n - 1) / 8) * 8 + 1; }

export function videoSource(e: Engine, max = MAX_TASK_FRAMES): VideoSource | null {
  const p = e.current, l = p?.activeLayer;
  if (!p || !l?.video) return null;
  const vt = e.video, v = l.video, tr = vt?.tracks[l.id];
  if (!vt || !tr) return null;
  const from = Math.max(vt.workIn, tr.start), to = Math.min(vt.workOut, tr.start + tr.length);
  const frames: Raster[] = [], original: Raster[] = [];
  let first = -1;
  for (let t = from; t < to; t++) {
    const i = footageFrame(v, tr, vt, t);
    if (i < 0 || i >= v.frames.length) continue;
    if (first < 0) first = t;
    const orig = footagePixels(v.original[i], v.interpret);
    frames.push(v.unaltered ? orig : t === vt.current && l.raster ? l.raster : footagePixels(v.frames[i], v.interpret));
    original.push(orig);
  }
  const available = frames.length, n = eightKPlusOne(Math.min(max, available));
  return { layerId: l.id, name: l.name, start: first < 0 ? from : first, frames: frames.slice(0, n), original: original.slice(0, n), available, fps: vt.fps };
}

function pixels(r: Raster, w: number, h: number): Uint8ClampedArray {
  const c = new OffscreenCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D;
  g.drawImage(r.canvas as CanvasImageSource, 0, 0);
  return g.getImageData(0, 0, w, h).data;
}

export function differs(a: Raster, b: Raster): boolean {
  if (a === b) return false;
  if (a.width !== b.width || a.height !== b.height) return true;
  const x = pixels(a, a.width, a.height), y = pixels(b, b.width, b.height);
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return true;
  return false;
}

export function strokesBetween(painted: Raster, original: Raster): Raster {
  const w = painted.width, h = painted.height, out = new Raster(w, h);
  const a = pixels(painted, w, h), b = pixels(original, w, h), img = out.ctx.createImageData(w, h);
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2] && a[i + 3] === b[i + 3]) continue;
    img.data[i] = a[i]; img.data[i + 1] = a[i + 1]; img.data[i + 2] = a[i + 2]; img.data[i + 3] = a[i + 3];
  }
  out.ctx.putImageData(img, 0, 0);
  out.touch();
  return out;
}

export function paintedKeyframes(src: VideoSource): number[] {
  const out: number[] = [];
  for (let i = 0; i < src.frames.length; i += 8) if (differs(src.frames[i], src.original[i])) out.push(i);
  return out;
}

function addAbove(e: Engine, aboveId: ID | null, name: string, frames: Raster[], start: number): ID | null {
  const p = e.current;
  if (!p) return null;
  if (aboveId && p.layer(aboveId)) e.selectLayer(aboveId);
  const before = new Set(p.doc.layers.map((l) => l.id));
  if (!e.addVideoLayer(name, frames, start)) return null;
  return p.doc.layers.find((l) => !before.has(l.id))?.id ?? null;
}

export function landVideo(e: Engine, aboveId: ID | null, start: number, name: string, matteName: string, frames: Raster[], matte: Raster[] | null): { result: ID | null; matte: ID | null } {
  const p = e.current, out = { result: null as ID | null, matte: null as ID | null };
  if (!p || (!frames.length && !matte?.length)) return out;
  const vt = e.video;
  p.history.begin(name, { ...p.snapshot(), video: vt ? structuredClone(vt) : null });
  try {
    if (frames.length) out.result = addAbove(e, aboveId, name, frames, start);
    if (matte?.length && (out.result || !frames.length)) {
      out.matte = addAbove(e, out.result ?? aboveId, matteName, matte, start);
      if (out.matte) e.toggleVisibility(out.matte);
    }
    const keep = out.result ?? out.matte;
    if (keep) e.selectLayer(keep);
  } finally {
    const v = e.video;
    p.history.end({ ...p.snapshot(), video: v ? structuredClone(v) : null });
    e.emit('history', null);
    e.emit('timeline', null);
    e.emit('render', null);
  }
  return out;
}
