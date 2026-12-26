import { applyMat, boundsOf, intersectRect, invert, matScale, mul, placement, sameTransform, scaling, setMat, transformBounds, translation, type Mat } from './geometry';
import { Raster, createSurface, ctxOf, type Ctx2D, type Surface } from './surface';
import type { ID, Layer, Rect, SmartObject, Transform } from './types';

export const SVG_MIME = 'image/svg+xml';

export interface ArtPainter { width: number; height: number; draw(ctx: Ctx2D): void }
export type ArtSource = (sm: SmartObject) => ArtPainter | null;

export const isArtwork = (l: Layer | null | undefined): boolean => !!l?.smart && !l.smart.nested && !l.smart.stack && (!!l.smart.art || l.smart.original?.mime === SVG_MIME);

const contentOf = (sm: SmartObject): object => sm.art ?? sm.original ?? sm;

export const artPlain = (l: Layer): boolean => {
  const sm = l.smart, r = l.raster;
  return isArtwork(l) && !!sm && !!r && !l.channels && !sm.warp && !sm.deform && !sm.filters.some((f) => f.enabled) && sm.source.width === r.width && sm.source.height === r.height;
};

export const artShort = (l: Layer, scale: number, t: Transform = l.transform): boolean => artPlain(l) && (t.w * scale > (l.raster as Raster).width * 1.01 || t.h * scale > (l.raster as Raster).height * 1.01);

const MAX_PIXELS = 64_000_000, MAX_SIDE = 16_384;

export function artSize(w: number, h: number): { w: number; h: number } {
  const k = Math.min(1, MAX_SIDE / Math.max(w, h), Math.sqrt(MAX_PIXELS / Math.max(1, w * h)));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

function paint(painter: ArtPainter, ctx: Ctx2D, m: Mat): void {
  ctx.save();
  setMat(ctx, m);
  ctx.beginPath();
  ctx.rect(0, 0, painter.width, painter.height);
  ctx.clip();
  painter.draw(ctx);
  ctx.restore();
}

export function artRaster(painter: ArtPainter, w: number, h: number): Raster {
  const size = artSize(w, h), r = new Raster(size.w, size.h);
  paint(painter, r.ctx, scaling(size.w / painter.width, size.h / painter.height));
  r.touch();
  return r;
}

export interface ArtPiece { surface: Surface; matrix: Mat }
interface Kept extends ArtPiece { ref: object; t: Transform; z: number; area: Rect }

const SLOW_MS = 24, SETTLE_MS = 90, KEEP = 8, WINDOW_PIXELS = 24_000_000;
const holds = (a: Rect, b: Rect): boolean => b.x >= a.x - 1e-6 && b.y >= a.y - 1e-6 && b.x + b.w <= a.x + a.w + 1e-6 && b.y + b.h <= a.y + a.h + 1e-6;

export class ArtSharp {
  stamp = 0;
  private readonly kept = new Map<ID, Kept>();
  private readonly cost = new WeakMap<object, number>();
  private readonly due = new Map<ID, string>();
  private readonly waits = new Map<ID, { key: string; timer: ReturnType<typeof setTimeout> }>();

  constructor(private readonly painterOf: ArtSource, private readonly redraw: (() => void) | null = null) {}

  at(l: Layer, view: Mat, W: number, H: number): ArtPiece | null {
    const z = matScale(view), sm = l.smart, t = l.transform;
    if (!sm || !artShort(l, z)) return null;
    const painter = this.painterOf(sm);
    if (!painter) return null;
    const inv = invert(view), seen = boundsOf([applyMat(inv, 0, 0), applyMat(inv, W, 0), applyMat(inv, W, H), applyMat(inv, 0, H)]);
    const whole = transformBounds(t), area = intersectRect(whole, seen);
    if (!area) return null;
    const ref = contentOf(sm), was = this.redraw ? this.kept.get(l.id) : undefined;
    const ours = !!was && was.ref === ref && sameTransform(was.t, t) && holds(was.area, area);
    if (was && ours && Math.abs(was.z - z) < 1e-9) return was;
    if (this.redraw && (this.cost.get(ref) ?? 0) > SLOW_MS) {
      const key = `${z.toFixed(6)}|${Math.round(area.x * z)},${Math.round(area.y * z)}`;
      if (this.due.get(l.id) !== key) {
        const wait = this.waits.get(l.id);
        if (wait?.key !== key) {
          if (wait) clearTimeout(wait.timer);
          this.waits.set(l.id, { key, timer: setTimeout(() => { this.waits.delete(l.id); this.due.set(l.id, key); this.stamp++; this.redraw?.(); }, SETTLE_MS) });
        }
        return ours ? was ?? null : null;
      }
      this.due.delete(l.id);
    }
    const flat = view[1] === 0 && view[2] === 0;
    const window = (a: Rect): Rect => {
      if (!flat) return a;
      const x0 = (Math.floor(view[4] + a.x * z) - view[4]) / z, y0 = (Math.floor(view[5] + a.y * z) - view[5]) / z;
      return { x: x0, y: y0, w: Math.ceil((a.x + a.w - x0) * z) / z, h: Math.ceil((a.y + a.h - y0) * z) / z };
    };
    const fits = (r: Rect): boolean => r.w * z * r.h * z <= WINDOW_PIXELS && Math.max(r.w, r.h) * z <= MAX_SIDE;
    const wide = this.redraw ? intersectRect(whole, { x: seen.x - seen.w / 4, y: seen.y - seen.h / 4, w: seen.w * 1.5, h: seen.h * 1.5 }) : null;
    let win = window(wide && fits(wide) ? wide : area);
    if (win.w * z * win.h * z > MAX_PIXELS * 2 || Math.max(win.w, win.h) * z > 32_000) return null;
    const surface = createSurface(Math.max(1, Math.round(win.w * z)), Math.max(1, Math.round(win.h * z))), started = performance.now();
    win = { ...win, w: surface.width / z, h: surface.height / z };
    paint(painter, ctxOf(surface), mul(mul(scaling(z, z), translation(-win.x, -win.y)), placement(t, painter.width, painter.height)));
    this.cost.set(ref, performance.now() - started);
    const piece: Kept = { surface, matrix: [1 / z, 0, 0, 1 / z, win.x, win.y], ref, t: { ...t }, z, area: win };
    if (this.redraw) {
      this.kept.delete(l.id);
      this.kept.set(l.id, piece);
      while (this.kept.size > KEEP) this.kept.delete(this.kept.keys().next().value as ID);
    }
    return piece;
  }

  changed(): void { this.stamp++; this.redraw?.(); }

  clear(): void { this.kept.clear(); }

  get bytes(): number { let n = 0; for (const k of this.kept.values()) n += k.surface.width * k.surface.height * 4; return n; }
}
