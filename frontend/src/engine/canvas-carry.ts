/** What a change of the whole canvas carries beside the layers' own boxes: the places that animation frames, Position
 *  keyframes and layer comps keep of every layer, the shapes of frame folders, and the document's paths. Frames,
 *  keyframes and paths live outside the document, so the step keeps how to take them back and make the change again. */
import { inverse3, project } from './distort';
import { boundsOf, invert } from './geometry';
import type { Carried } from './history';
import { mapPath, type PathSet, type VectorPath } from './paths';
import type { Project } from './project';
import { scaledEffects } from './style-extras';
import type { FrameLayer, Timeline } from './timeline';
import { effectsFromData, type CanvasSince, type Doc, type FrameSpec, type ID, type Layer, type LayerComp, type LayerEffects, type Pt } from './types';
import { valueAt, type Keyframe, type Track } from './video-timeline';

type PointMap = (x: number, y: number) => Pt;
type Plane = readonly number[];

/** `map` takes a point of the old canvas to the new one (absent: the canvas stayed and only boxes changed); a perspective
 *  gives its 3 by 3 `plane` too. `styles` is what layer styles were scaled by. */
export interface CanvasChange { map?: PointMap; plane?: Plane; styles?: number }

export interface CarryHost {
  timelineOf(p: Project): Timeline;
  setTimeline(p: Project, t: Timeline): void;
  pathSet(p: Project): PathSet;
  changed(p: Project, what: 'timeline' | 'paths'): void;
}

/** A layer's corner before and after, and the four numbers that turn a distance from the first into one from the second. */
interface Place { from: Pt; to: Pt; m: readonly [number, number, number, number] }

const SAME: Plane = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const planeOf = (map: PointMap): Plane => {
  const o = map(0, 0), i = map(1, 0), j = map(0, 1);
  return [i.x - o.x, j.x - o.x, o.x, i.y - o.y, j.y - o.y, o.y, 0, 0, 1];
};
const joined = (b: Plane, a: Plane): Plane => [0, 3, 6].flatMap((r) => [0, 1, 2].map((c) => b[r] * a[c] + b[r + 1] * a[c + 3] + b[r + 2] * a[c + 6]));

export const styleScaled = (fx: LayerEffects, k: number): LayerEffects => effectsFromData(scaledEffects(fx, k), true) as LayerEffects;

/** A fill layer is always drawn over the whole canvas, so its corner is the canvas's. */
const cornerOf = (l: Layer): Pt => (l.fillContent ? { x: 0, y: 0 } : { x: l.transform.x, y: l.transform.y });

/** How far a small step across or down at `x`, `y` goes: the same everywhere but under a perspective. */
function stepAt(q: Plane, x: number, y: number): Place['m'] {
  if (!q[6] && !q[7]) return [q[0], q[3], q[1], q[4]];
  const a = project(q, x - 0.5, y), b = project(q, x + 0.5, y), c = project(q, x, y - 0.5), d = project(q, x, y + 0.5), m: Place['m'] = [b.x - a.x, b.y - a.y, d.x - c.x, d.y - c.y];
  return m.every(Number.isFinite) ? m : [1, 0, 0, 1];
}

const centreOf = ({ transform: t }: Layer): Pt => ({ x: t.x + t.w / 2, y: t.y + t.h / 2 });

/** Each layer's place through `plane`. With `free` the layers may have moved on their own as well, so the new corner is
 *  where the canvas alone would have put the old one. */
function placesOf(before: readonly Layer[], after: readonly Layer[], plane: Plane, free = false): Map<ID, Place> {
  const now = new Map(after.map((l) => [l.id, l] as const)), out = new Map<ID, Place>();
  for (const l of before) {
    const n = now.get(l.id);
    if (!n) continue;
    const c = centreOf(l), at = free && !l.fillContent ? project(plane, c.x, c.y) : null;
    out.set(l.id, { from: cornerOf(l), to: at ? { x: at.x - n.transform.w / 2, y: at.y - n.transform.h / 2 } : cornerOf(n), m: stepAt(plane, c.x, c.y) });
  }
  return out;
}

const placed = (q: Pt, { from, to, m }: Place): Pt => {
  const x = q.x - from.x, y = q.y - from.y;
  return { x: to.x + m[0] * x + m[2] * y, y: to.y + m[1] * x + m[3] * y };
};

const turnedBack = ({ from, to, m }: Place): Place => {
  const [a, b, c, d] = invert([m[0], m[1], m[2], m[3], 0, 0]);
  return { from: to, to: from, m: [a, b, c, d] };
};

/** Position keyframes under a change. Where it keeps the axes apart each key is carried (a quarter turn hands the keys of
 *  one axis to the other); at any other angle both axes get a key wherever either had one, and one more just before a
 *  held value jumps while the other axis moves. */
function carriedKeys(keys: Track['keys'], p: Place): Pick<Track['keys'], 'x' | 'y'> {
  const { from, to, m: [a, b, c, d] } = p;
  const each = (ks: Keyframe[] | undefined, at: number, k: number, base: number): Keyframe[] | undefined => ks?.map((q) => ({ ...q, v: base + k * (q.v - at) }));
  if (!b && !c) return { x: each(keys.x, from.x, a, to.x), y: each(keys.y, from.y, d, to.y) };
  if (!a && !d) return { x: each(keys.y, from.y, c, to.x), y: each(keys.x, from.x, b, to.y) };
  const x: Keyframe[] = [], y: Keyframe[] = [], times = [...new Set([...(keys.x ?? []), ...(keys.y ?? [])].map((q) => q.t))].sort((p, q) => p - q);
  const leaving = (ks: Keyframe[] | undefined, t: number): Keyframe['interp'] | null => {
    const i = (ks ?? []).reduce((n, q, j) => (q.t <= t ? j : n), -1);
    return ks && i >= 0 && i < ks.length - 1 ? ks[i].interp : null;
  };
  const put = (t: number, interp: Keyframe['interp']): void => {
    const q = placed({ x: valueAt(keys.x, t, from.x), y: valueAt(keys.y, t, from.y) }, p);
    x.push({ t, v: q.x, interp });
    y.push({ t, v: q.y, interp });
  };
  times.forEach((t, i) => {
    const next = times[i + 1] ?? t, ways = [leaving(keys.x, t), leaving(keys.y, t)], jumps = ways.includes('hold'), both = jumps && ways.includes('linear') && next - t > 1;
    put(t, jumps && !both ? 'hold' : 'linear');
    if (both) put(next - 1, 'hold');
  });
  return { x, y };
}

/** A frame folder's shape once the canvas changed: whole pixels around where its corners went, so a picture placed in it
 *  still covers it. */
function carriedFrame(f: FrameSpec, q: Plane): FrameSpec {
  const b = boundsOf([project(q, f.x, f.y), project(q, f.x + f.w, f.y), project(q, f.x + f.w, f.y + f.h), project(q, f.x, f.y + f.h)]);
  const x = Math.floor(b.x + 1e-6), y = Math.floor(b.y + 1e-6);
  return { ...f, x, y, w: Math.max(2, Math.ceil(b.x + b.w - 1e-6) - x), h: Math.max(2, Math.ceil(b.y + b.h - 1e-6) - y) };
}

function carriedComp(comp: LayerComp, places: ReadonlyMap<ID, Place>, k: number | undefined): LayerComp {
  const layers: LayerComp['layers'] = {};
  for (const [id, e] of Object.entries(comp.layers)) {
    const p = places.get(id), fx = k && e.effects ? effectsFromData(e.effects, true) : null;
    layers[id] = { ...e, ...(p && e.x !== undefined && e.y !== undefined ? placed({ x: e.x, y: e.y }, p) : {}), ...(k && fx ? { effects: styleScaled(fx, k) } : {}) };
  }
  return { ...comp, layers };
}

/** Whether another frame, a Position keyframe or a layer comp puts layer `l` somewhere else than it is now, so that its
 *  pixels off the canvas are still wanted. */
export function shownElsewhere(p: Project, t: Timeline, l: Layer): boolean {
  const keys = t.video?.tracks[l.id]?.keys, { x, y } = l.transform;
  const away = (q: { x?: number; y?: number } | undefined): boolean => q?.x !== undefined && q.y !== undefined && (Math.abs(q.x - x) > 1e-6 || Math.abs(q.y - y) > 1e-6);
  return !!keys?.x?.length || !!keys?.y?.length || t.frames.some((f) => f.id !== t.current && away(f.state[l.id])) || (p.doc.comps ?? []).some((c) => c.usePosition && away(c.layers[l.id]));
}

/** Moves frames, keyframes and, with a `plane`, paths, and returns how to go back and forth. Going back leaves what was not
 *  a step of its own: a frame or path made since stays, moved with the canvas; what is as it was left gets its exact old
 *  numbers. */
function carryOutside(host: CarryHost, p: Project, places: ReadonlyMap<ID, Place>, plane: Plane | null, k: number | undefined): Carried {
  const undone = new Map([...places].map(([id, q]) => [id, turnedBack(q)] as const)), inverse = plane ? inverse3(plane) ?? SAME : null;
  const moved = (s: FrameLayer, to: Place | undefined, by: number | undefined): FrameLayer => ({ ...s, ...(to ? placed(s, to) : {}), ...(by && s.fx ? { fx: styleScaled(s.fx, by) } : {}) });
  const through = (path: VectorPath, q: Plane): VectorPath => mapPath(path, (a) => project(q, a.x, a.y));
  let was = new Map<string, { now: FrameLayer; before: FrameLayer }>(), keys = new Map<ID, Pick<Track['keys'], 'x' | 'y'>>(), paths = new Map<ID, VectorPath>();

  const eachState = (fn: (s: FrameLayer, id: ID, key: string) => FrameLayer): void => {
    for (const f of host.timelineOf(p).frames) f.state = Object.fromEntries(Object.entries(f.state).map(([id, s]) => [id, fn(s, id, `${f.id} ${id}`)]));
  };
  const setKeys = (of: (id: ID, own: Track['keys']) => Pick<Track['keys'], 'x' | 'y'> | null): void => {
    const t = host.timelineOf(p), v = t.video;
    if (!v) return;
    const tracks = Object.fromEntries(Object.entries(v.tracks).map(([id, tr]) => {
      const next = of(id, tr.keys);
      if (!next) return [id, tr];
      const { x: _x, y: _y, ...rest } = tr.keys;
      return [id, { ...tr, keys: { ...(next.x ? { x: next.x } : {}), ...(next.y ? { y: next.y } : {}), ...rest } }];
    }));
    host.setTimeline(p, { ...t, video: { ...v, tracks } });
  };
  const tell = (): void => {
    const t = host.timelineOf(p);
    if (t.frames.length || t.video) host.changed(p, 'timeline');
    if (plane && host.pathSet(p).list.length) host.changed(p, 'paths');
  };

  const step: Carried = {
    forth() {
      was = new Map(); keys = new Map(); paths = new Map();
      eachState((s, id, key) => {
        const to = undone.get(id), now = moved(s, places.get(id), k), home = to ? placed(now, to) : s;
        if (home.x !== s.x || home.y !== s.y || now.fx !== s.fx) was.set(key, { now, before: s });
        return now;
      });
      setKeys((id, own) => {
        const to = places.get(id);
        if (!to || (!own.x?.length && !own.y?.length)) return null;
        keys.set(id, { x: own.x, y: own.y });
        return carriedKeys(own, to);
      });
      if (plane) for (const n of host.pathSet(p).list) { paths.set(n.id, structuredClone(n.path)); n.path = through(n.path, plane); }
      tell();
    },
    back() {
      eachState((s, id, key) => {
        const kept = was.get(key), to = moved(s, undone.get(id), k ? 1 / k : undefined);
        if (!kept) return to;
        const { now, before } = kept, still = s.x === now.x && s.y === now.y, plain = JSON.stringify(s.fx) === JSON.stringify(now.fx);
        return { ...to, ...(still ? { x: before.x, y: before.y } : {}), ...(plain && 'fx' in before ? { fx: before.fx } : {}) };
      });
      setKeys((id) => keys.get(id) ?? null);
      if (plane && inverse) for (const n of host.pathSet(p).list) {
        const own = paths.get(n.id), same = !!own && JSON.stringify(through(own, plane)) === JSON.stringify(n.path);
        n.path = own && same ? structuredClone(own) : through(n.path, inverse);
      }
      tell();
    },
  };
  step.forth();
  return step;
}

/** Carries everything above through the change that took `prior` to the document `p` holds now. */
export function carryKept(host: CarryHost, p: Project, prior: Doc, c: CanvasChange): Carried {
  const k = c.styles && c.styles !== 1 ? c.styles : undefined, plane = c.plane ?? (c.map ? planeOf(c.map) : null), places = placesOf(prior.layers, p.doc.layers, plane ?? SAME);
  if (plane && p.doc.layers.some((l) => l.frame)) p.setLayers(p.doc.layers.map((l) => (l.frame ? { ...l, frame: carriedFrame(l.frame, plane) } : l)));
  const doc = p.doc, since: CanvasSince = { plane: plane ? joined(plane, doc.canvas?.plane ?? SAME) : doc.canvas?.plane ?? SAME, styles: (doc.canvas?.styles ?? 1) * (k ?? 1) };
  p.doc = { ...doc, ...(plane || k ? { canvas: since } : {}), ...(doc.comps?.length ? { comps: doc.comps.map((x) => carriedComp(x, places, k)) } : {}), ...(doc.lastState ? { lastState: carriedComp(doc.lastState, places, k) } : {}) };
  return carryOutside(host, p, places, plane, k);
}

/** Going to a snapshot whose canvas is not the one `prior` had: frames, keyframes and paths go to it as well. Null when
 *  the canvas is the same, since layers moved on their own do not move them. */
export function carryBetween(host: CarryHost, p: Project, prior: Doc): Carried | null {
  const from = prior.canvas ?? { plane: SAME, styles: 1 }, to = p.doc.canvas ?? { plane: SAME, styles: 1 }, home = inverse3(from.plane);
  if (!home || (from.styles === to.styles && from.plane.every((v, i) => v === to.plane[i]))) return null;
  const plane = joined(to.plane, home).map((v, _i, all) => v / all[8]), k = to.styles / from.styles;
  return carryOutside(host, p, placesOf(prior.layers, p.doc.layers, plane, true), plane, k === 1 ? undefined : k);
}
