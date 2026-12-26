import '@formai/vector/ui/kit/kit.css';
import '@formai/vector/ui/kit/embed.css';
import { Project, type AppearanceItem, type Color, type Doc, type FillRule, type Gradient, type Paint, type PathData, type PathNode } from '@formai/vector/engine';
import { newDoc, newId } from '@formai/vector/engine/doc';
import { boolean } from '@formai/vector/engine/kernel';
import { cssColor, solid } from '@formai/vector/engine/paint';
import { renderDocument } from '@formai/vector/engine/render';
import { blobToDataUrl, dataUrlToBlob, exportSvg } from '@formai/vector/io/svg';
import { docFromManifest } from '@formai/vector/io/native';
import { openVectorEditor, type VectorEditor } from '@formai/vector/ui/kit/embed';
import { pathBounds, type Pt, type Rect, type RGB, type ShapeGradient, type ShapeStroke, type ShapeStyle, type SmartOriginal, type VectorArt, type VectorPath } from '../engine';
import { SVG_MIME, type ArtPainter } from '../engine/vector-art';
import { matScale } from '../engine/geometry';
import { zipFiles } from '../io/zip';

export interface Artwork { art: VectorArt; original: SmartOriginal }
export interface NamedArtwork extends Artwork { name: string }

const svgFile = (name: string, svg: string): SmartOriginal => ({ name: `${name.replace(/[\\/:*?"<>|]/g, ' ').trim() || 'Artwork'}.svg`, mime: SVG_MIME, data: new TextEncoder().encode(svg) });
const asDoc = (art: VectorArt): Doc => art.doc as unknown as Doc;
const kept = (doc: Doc): VectorArt['doc'] => doc as unknown as VectorArt['doc'];

function boardOf(doc: Doc, i = 0): Rect {
  const a = doc.artboards[i] ?? doc.artboards[0];
  return { x: a.x, y: a.y, w: Math.max(1, a.w), h: Math.max(1, a.h) };
}

async function svgOf(doc: Doc, board: number, name: string): Promise<SmartOriginal> {
  const p = new Project('formvis', doc, name);
  for (const key of Object.keys(doc.images)) { const b = key.startsWith('data:') ? dataUrlToBlob(key) : null; if (b) p.assets.set(key, b); }
  return svgFile(name, await exportSvg(p, { artboard: board, precision: 4, sized: true }));
}

export async function paintArtwork(art: VectorArt): Promise<ArtPainter> {
  const doc = asDoc(art), pictures = new Map<string, ImageBitmap>();
  await Promise.all(Object.keys(doc.images ?? {}).map(async (key) => {
    const blob = key.startsWith('data:') ? dataUrlToBlob(key) : null;
    if (blob) try { pictures.set(key, await createImageBitmap(blob)); } catch { /* a picture that does not decode is left out, as the editor leaves it */ }
  }));
  const { x, y, w, h } = art.box, board = doc.artboards.find((a) => a.x === x && a.y === y && a.w === w && a.h === h);
  return {
    width: w, height: h,
    draw(ctx) {
      const c = ctx as CanvasRenderingContext2D;
      c.translate(-x, -y);
      if (board?.bg) { c.fillStyle = cssColor(board.bg); c.fillRect(x, y, w, h); }
      const m = c.getTransform();
      renderDocument(c, { doc, scale: matScale([m.a, m.b, m.c, m.d, m.e, m.f]), outline: false, assets: (key) => pictures.get(key) ?? null });
    },
  };
}

/** `done` gets the artwork and how much its artboard grew on each axis while it was open. */
export interface EditRequest { host: HTMLElement; name: string; art: VectorArt | null; svg: string | null; width: number; height: number; language: string; fonts(): string[]; notify(text: string, kind: 'info' | 'error'): void; done(result: Artwork, grow: Pt): void; cancel(): void }

export function editArtwork(r: EditRequest): VectorEditor {
  let from: Rect | null = null;
  const board = (doc: Doc): Rect => boardOf(doc, r.art ? Math.max(0, doc.artboards.findIndex((a) => a.x === r.art?.box.x && a.y === r.art?.box.y)) : 0);
  const editor = openVectorEditor(r.host, {
    ...(r.art ? { doc: asDoc(r.art) } : r.svg ? { svg: r.svg } : {}),
    width: r.width, height: r.height, unit: 'px', language: r.language, storagePrefix: 'formvis.vector.',
    fonts: { families: r.fonts, stylesOf: () => ['Regular', 'Italic', 'Bold', 'Bold Italic'], aliasesOf: () => '' },
    notify: r.notify,
    onCancel: r.cancel,
    onDone: ({ svg, doc }) => {
      const box = board(doc);
      r.done({ art: { doc: kept(doc), box }, original: svgFile(r.name, svg) }, from ? { x: box.w / from.w, y: box.h / from.h } : { x: 1, y: 1 });
    },
  });
  const opened = editor.engine.current?.doc;
  if (opened) from = r.art?.box ?? board(opened);
  return editor;
}

/** A FormPath project (its unpacked zip) as one artwork for each artboard, its pictures carried inside the document. */
export async function artworkFromProject(files: ReadonlyMap<string, Uint8Array>, name: string): Promise<NamedArtwork[]> {
  const at = [...files.keys()].find((f) => /(^|\/)manifest\.json$/.test(f) && f.split('/').length <= 2);
  if (!at) throw new Error(`${name} is not a FormPath project.`);
  const doc = docFromManifest(JSON.parse(new TextDecoder().decode(files.get(at))) as Record<string, unknown>), root = at.slice(0, -'manifest.json'.length);
  const inside = new Map<string, string>();
  for (const key of Object.keys(doc.images)) {
    const bytes = files.get(`${root}images/${key}`);
    if (bytes) inside.set(key, await blobToDataUrl(new Blob([bytes.slice()], { type: doc.images[key].mime })));
  }
  const whole = inside.size ? JSON.parse(JSON.stringify(doc), (k, v: unknown) => (typeof v === 'string' && (k === 'src' || k === 'texture') ? inside.get(v) ?? v : v)) as Doc : doc;
  whole.images = Object.fromEntries(Object.entries(doc.images).map(([k, v]) => [inside.get(k) ?? k, v]));
  return Promise.all(whole.artboards.map(async (a, i) => ({ name: whole.artboards.length > 1 ? `${name} ${a.name}` : name, art: { doc: kept(whole), box: boardOf(whole, i) }, original: await svgOf(whole, i, name) })));
}

/** The artwork as a FormPath project whose one artboard is the layer, its pictures as files beside the manifest. */
export async function projectFromArtwork(art: VectorArt): Promise<Blob> {
  const doc = asDoc(art), { x, y, w, h } = art.box, boards = doc.artboards.filter((a) => a.x === x && a.y === y && a.w === w && a.h === h).slice(0, 1);
  const names = new Map<string, string>(), files: Array<{ name: string; blob: Blob }> = [];
  for (const [key, info] of Object.entries(doc.images ?? {})) {
    const blob = key.startsWith('data:') ? dataUrlToBlob(key) : null;
    if (!blob) continue;
    const name = `picture-${names.size + 1}.${/^image\/([a-z0-9]+)/.exec(info.mime ?? blob.type)?.[1] ?? 'png'}`;
    names.set(key, name);
    files.push({ name: `images/${name}`, blob });
  }
  const whole: Doc = { ...doc, artboards: boards.length ? boards : doc.artboards, images: Object.fromEntries(Object.entries(doc.images ?? {}).map(([k, v]) => [names.get(k) ?? k, v])) };
  const manifest = JSON.stringify({ format: 'com.nodemode.formpath', version: 1, app: 'formvis', document: whole }, (k, v: unknown) => (typeof v === 'string' && (k === 'src' || k === 'texture') ? names.get(v) ?? v : v));
  return zipFiles([{ name: 'manifest.json', blob: new Blob([manifest], { type: 'application/json' }) }, ...files]);
}

const rgb = (c: RGB): Color =>({ kind: 'rgb', r: c.r, g: c.g, b: c.b });

function gradientPaint(g: ShapeGradient, b: Rect): Paint {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, a = (g.angle * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a);
  const reach = g.type === 'radial' ? Math.max(1, Math.hypot(b.w, b.h) / 2) : (Math.abs(dx) * b.w + Math.abs(dy) * b.h) / 2 || 1;
  const gradient: Gradient = {
    kind: g.type === 'radial' ? 'radial' : 'linear', angle: -g.angle, aspect: 1,
    stops: [...g.stops].sort((p, q) => p.at - q.at).map((s) => ({ offset: Math.min(1, Math.max(0, s.at)), color: rgb(s.color), opacity: s.alpha ?? 1, mid: 0.5 })),
    geom: g.type === 'radial' ? { x1: cx, y1: cy, x2: cx + reach, y2: cy } : { x1: cx - dx * reach, y1: cy - dy * reach, x2: cx + dx * reach, y2: cy + dy * reach },
  };
  return { type: 'gradient', gradient };
}

function strokeItem(s: ShapeStroke, closed: boolean, b: Rect): AppearanceItem {
  const w = s.width, dotted = s.dash === 'dotted', drawn = closed && s.align && s.align !== 'center' ? 2 * w : w;
  const cap = dotted ? (s.cap === 'square' ? 'square' : 'round') : s.dash === 'dashed' ? s.cap ?? 'butt' : s.cap ?? 'round';
  const dash = s.dashes?.length ? s.dashes.map((d) => Math.max(0.001, d) * w) : s.dash === 'dashed' ? (s.cap && s.cap !== 'butt' ? [Math.max(0.001, 4 * w - drawn), 2 * w + drawn] : [4 * w, 2 * w]) : dotted ? [0.001, 2 * w] : [];
  return {
    kind: 'stroke', paint: s.gradient ? gradientPaint(s.gradient, b) : solid(rgb(s.color)), width: w, cap, join: s.join ?? 'round', miter: Math.max(1, Math.min(10, s.miter ?? 4)), align: closed ? s.align ?? 'center' : 'center',
    dash, dashOffset: (s.dashOffset ?? 0) * w, dashCorners: false, startArrow: 'none', endArrow: 'none', arrowScale: [100, 100], arrowAlign: 'extend', profile: null, brush: null,
    opacity: Math.max(0, Math.min(1, s.opacity ?? 1)), blend: 'normal', visible: true, effects: [],
  };
}

function outlineOf(path: VectorPath): { d: PathData; rule: FillRule } {
  const part = (sp: VectorPath['subpaths'][number]): PathData => [{ closed: sp.closed, pts: sp.anchors.map((a) => ({ x: a.x, y: a.y, ix: a.inX, iy: a.inY, ox: a.outX, oy: a.outY })) }];
  const subpaths = path.subpaths.filter((sp) => sp.anchors.length > 1), rule: FillRule = path.evenOdd ? 'evenodd' : 'nonzero';
  if (!subpaths.some((sp) => sp.op && sp.op !== 'combine')) return { d: subpaths.flatMap(part), rule };
  let made: PathData = [], run: PathData = [];
  const flush = (): void => { if (run.length) made = boolean(made, run, 'unite', 'nonzero', rule); run = []; };
  for (const sp of subpaths) {
    if (!sp.op || sp.op === 'combine') { run.push(...part(sp)); continue; }
    flush();
    made = boolean(made, part(sp), sp.op, 'nonzero', 'nonzero');
  }
  flush();
  return { d: made, rule: 'nonzero' };
}

/** A shape layer's outline and paint as an editable document. `changed` is true where the document has no match for a
 *  paint: a sweep gradient becomes a linear one and a pattern its plain color. */
export async function artworkFromShape(path: VectorPath, style: ShapeStyle, width: number, height: number, name: string): Promise<{ artwork: Artwork; changed: boolean }> {
  const doc = newDoc(width, height, { units: 'px', title: name }), { d, rule } = outlineOf(path), b = pathBounds(path) ?? { x: 0, y: 0, w: width, h: height }, s = style.stroke, items: AppearanceItem[] = [];
  if (style.gradient || style.fill) items.push({ kind: 'fill', paint: style.gradient ? gradientPaint(style.gradient, b) : solid(rgb(style.fill as RGB)), opacity: 1, blend: 'normal', visible: true, effects: [] });
  if (s && s.width > 0) items.push(strokeItem(s, path.subpaths.every((sp) => sp.closed), b));
  const node: PathNode = { id: newId(), kind: 'path', name, d, rule, opacity: 1, blend: 'normal', ap: { items, effects: [] } };
  doc.layers = [{ ...doc.layers[0], children: [node] }];
  const changed = style.gradient?.type === 'angle' || s?.gradient?.type === 'angle' || (!!style.pattern && !style.gradient) || (!!s?.pattern && !s.gradient);
  return { artwork: { art: { doc: kept(doc), box: boardOf(doc) }, original: await svgOf(doc, 0, name) }, changed };
}
