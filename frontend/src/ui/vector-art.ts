import type { Engine, ID, Layer, Pt, Rect, SmartObject, SmartOriginal, VectorArt } from '../engine';
import { SVG_MIME, artPlain, isArtwork, type ArtPainter } from '../engine/vector-art';
import { svgPicture, svgSize } from '../io/images';
import { svgSource } from '../io/svg-layers';
import { unzip } from '../io/zip';
import type { Artwork } from '../vector/library';
import { holdDialogs } from './dialogs';
import { el } from './dom';
import { fontFamilies } from './fonts';
import { language, t } from './i18n';
import { toast } from './toast';

type Library = typeof import('../vector/library');
let library: Promise<Library> | null = null;
/** The vector library, fetched the first time artwork is edited, converted or shown larger than its pixels. */
export const vectorLibrary = (): Promise<Library> => (library ??= import('../vector/library').catch((err) => { library = null; throw err; }));

export const isVectorProject = (f: File): boolean => /\.fpth$/i.test(f.name);

const message = (err: unknown): string => (err instanceof Error ? err.message : String(err));
type Content = Pick<SmartObject, 'art' | 'original'>;
const svgText = (o: SmartOriginal | null | undefined): string | null => (o?.mime === SVG_MIME ? new TextDecoder().decode(o.data) : null);
export const svgContent = (svg: string, name: string): Content => ({ art: null, original: { name: `${name || 'Artwork'}.svg`, mime: SVG_MIME, data: new TextEncoder().encode(svg) } });

async function svgPainter(o: SmartOriginal): Promise<ArtPainter> {
  const blob = new Blob([o.data.slice()], { type: SVG_MIME }), size = (await svgSize(blob)) ?? { width: 1024, height: 1024 }, img = await svgPicture(blob, size.width, size.height);
  return { width: size.width, height: size.height, draw: (ctx) => { (ctx as CanvasRenderingContext2D).drawImage(img, 0, 0, size.width, size.height); } };
}

export class VectorArtwork {
  private readonly painters = new WeakMap<object, ArtPainter | 'loading' | 'failed'>();
  private readonly waits = new WeakMap<object, Promise<void>>();
  private editing: (() => void) | null = null;

  constructor(private readonly engine: Engine) {
    engine.artSource = (sm) => this.painter(sm);
    engine.artLoad = () => this.ready();
  }

  get open(): boolean { return !!this.editing; }

  private painter(sm: SmartObject): ArtPainter | null {
    const key = sm.art ?? sm.original, have = key ? this.painters.get(key) : 'failed';
    if (have && typeof have === 'object') return have;
    if (!have) void this.prepare(sm).then(() => this.engine.artChanged());
    return null;
  }

  prepare(sm: Content): Promise<void> {
    const key = sm.art ?? sm.original;
    if (!key || typeof this.painters.get(key) === 'object') return Promise.resolve();
    const running = this.waits.get(key);
    if (running) return running;
    this.painters.set(key, 'loading');
    const run = (async (): Promise<void> => {
      try { this.painters.set(key, sm.art ? await (await vectorLibrary()).paintArtwork(sm.art) : await svgPainter(sm.original as SmartOriginal)); } catch (err) {
        this.painters.set(key, 'failed');
        console.warn('formvis: vector artwork could not be drawn from its paths:', err);
      } finally { this.waits.delete(key); }
    })();
    this.waits.set(key, run);
    return run;
  }

  /** Waits for the drawings of the document's artwork, so an export or a rasterize draws every layer from its paths. */
  async ready(): Promise<void> {
    const layers = this.engine.current?.doc.layers.filter((l) => l.smart && artPlain(l)) ?? [];
    await Promise.all(layers.map((l) => this.prepare(l.smart as SmartObject)));
  }

  name(base: string): string {
    const have = new Set(this.engine.current?.doc.layers.map((l) => l.name) ?? []);
    let n = 1;
    while (have.has(`${base} ${n}`)) n++;
    return `${base} ${n}`;
  }

  private allowed(): boolean {
    if (!this.engine.current) return false;
    if (this.engine.artMode) return true;
    toast(t('Vector artwork needs an RGB, CMYK or Lab document. Change Image > Mode first.'), 'info');
    return false;
  }

  async create(): Promise<boolean> {
    const p = this.engine.current;
    if (!p || !this.allowed()) return false;
    this.engine.settle();
    const { width, height } = p.doc;
    return this.edit({ name: this.name(t('Vector Layer')), art: null, svg: null, width, height }, async (content, name) => {
      await this.prepare(content);
      const box = content.art?.box, size = box && (Math.abs(box.w - width) > 0.01 || Math.abs(box.h - height) > 0.01) ? { x: 0, y: 0, w: box.w, h: box.h } : null;
      return !!this.engine.addArtwork(name, content, size);
    });
  }

  async editLayer(id: ID | null = this.engine.current?.activeId ?? null): Promise<boolean> {
    const l = id ? this.engine.current?.layer(id) : null, sm = l?.smart;
    if (!l || !sm || !isArtwork(l)) { toast(t('Select a vector artwork layer first.'), 'info'); return false; }
    if (!this.allowed()) return false;
    this.engine.settle();
    const svg = svgText(sm.original), size = sm.art?.box ?? null, own = svg && !size ? await svgSize(new Blob([svg])) : null;
    return this.edit({ name: l.name, art: sm.art ?? null, svg, width: size?.w ?? own?.width ?? l.transform.w, height: size?.h ?? own?.height ?? l.transform.h }, async (content, _name, grow) => {
      await this.prepare(content);
      return this.engine.setArtwork(l.id, content, grow);
    });
  }

  private async edit(what: { name: string; art: VectorArt | null; svg: string | null; width: number; height: number }, done: (content: Content, name: string, grow: Pt) => Promise<boolean>): Promise<boolean> {
    if (this.editing) return false;
    const back = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const host = el(`<div class="cv-vector-editor" role="dialog" aria-modal="true" data-role="vector-editor" aria-label="${t('Edit Vector Artwork')}"></div>`);
    const release = holdDialogs();
    let editor: { destroy(): void } | null = null;
    const close = (): void => {
      if (!this.editing) return;
      this.editing = null;
      editor?.destroy();
      host.remove();
      release();
      back?.focus({ preventScroll: true });
    };
    this.editing = close;
    document.getElementById('overlay-root')?.appendChild(host);
    try {
      const lib = await vectorLibrary();
      if (!this.editing) return false;
      const project = this.engine.current;
      editor = lib.editArtwork({
        host, ...what, language: language(), fonts: fontFamilies, notify: (text, kind) => toast(text, kind),
        cancel: close,
        done: (result: Artwork, grow: Pt) => {
          void (async () => {
            try {
              if (this.engine.current !== project) throw new Error(t('The document changed while its artwork was open.'));
              if (await done(result, what.name, grow)) close();
              else toast(t('The artwork could not be put back in the document.'), 'error');
            } catch (err) { toast(message(err), 'error'); }
          })();
        },
      });
      return true;
    } catch (err) {
      close();
      toast(`${t('The vector editor could not open.')} ${message(err)}`, 'error');
      return false;
    }
  }

  private box(content: Content, painter: ArtPainter, at: { x: number; y: number } | null): Rect {
    const d = this.engine.current?.doc ?? { width: painter.width, height: painter.height };
    const k = at ? 1 : Math.min(1, d.width / painter.width, d.height / painter.height), w = Math.max(1, painter.width * k), h = Math.max(1, painter.height * k);
    return { x: Math.round(at ? at.x - w / 2 : (d.width - w) / 2), y: Math.round(at ? at.y - h / 2 : (d.height - h) / 2), w, h };
  }

  /** Artwork as a new layer, fitted to the canvas and centred, or at its own size around a point or in a box. */
  async place(content: Content, name: string, at: { x: number; y: number } | Rect | null = null, step = 'Place Vector Artwork', fresh = false): Promise<ID | null> {
    await this.prepare(content);
    const painter = this.painter({ source: null as never, filters: [], ...content });
    if (!painter) throw new Error(t('The artwork could not be drawn.'));
    if ((fresh || !this.engine.current) && !this.engine.newDocument(Math.max(1, Math.round(painter.width)), Math.max(1, Math.round(painter.height)), name, 'transparent')) return null;
    if (!this.allowed()) return null;
    return this.engine.addArtwork(name, content, at && 'w' in at ? at : this.box(content, painter, at), step);
  }

  async placeFile(f: File, at: { x: number; y: number } | null = null, fresh = false): Promise<number> {
    const name = f.name.replace(/\.[^.]+$/, '');
    if (isVectorProject(f)) {
      const lib = await vectorLibrary(), made = await lib.artworkFromProject(await unzip(await f.arrayBuffer()), name);
      let n = 0;
      for (const m of made) if (await this.place({ art: m.art, original: m.original }, m.name, at, undefined, fresh && !n)) n++;
      return n;
    }
    return (await this.place(svgContent(await svgSource(f), name), name, at, undefined, fresh)) ? 1 : 0;
  }

  async convertShapes(): Promise<boolean> {
    const e = this.engine, p = e.current;
    if (!p || !this.allowed()) return false;
    e.settle();
    const picked = p.doc.layers.filter((l): l is Layer => p.selectedIds.has(l.id)).flatMap((l) => { const s = e.shapeContent(l.id); return s ? [{ l, s }] : []; });
    if (!picked.length) { toast(t('Select a shape layer first.'), 'info'); return false; }
    try {
      const lib = await vectorLibrary(), made: Array<{ id: ID; content: Content }> = [];
      let changed = false;
      for (const { l, s } of picked) {
        const r = await lib.artworkFromShape(s.path, s.style, s.width, s.height, l.name);
        await this.prepare(r.artwork);
        changed ||= r.changed;
        made.push({ id: l.id, content: r.artwork });
      }
      if (e.current !== p || !e.shapesToArtwork(made)) return false;
      if (changed) toast(t('A sweep gradient became a linear one, and a pattern its plain color.'), 'info');
      return true;
    } catch (err) { toast(message(err), 'error'); return false; }
  }

  async replace(id: ID, svg: string): Promise<boolean> {
    return this.put(id, svgContent(svg, this.engine.current?.layer(id)?.name ?? ''));
  }

  async replaceFile(id: ID, f: File, step: string): Promise<boolean> {
    if (!isVectorProject(f)) return this.put(id, svgContent(await svgSource(f), f.name.replace(/\.[^.]+$/, '')), step);
    const [made] = await (await vectorLibrary()).artworkFromProject(await unzip(await f.arrayBuffer()), f.name.replace(/\.[^.]+$/, ''));
    return !!made && this.put(id, { art: made.art, original: made.original }, step);
  }

  async projectOf(l: Layer): Promise<Blob | null> {
    return l.smart?.art ? (await vectorLibrary()).projectFromArtwork(l.smart.art) : null;
  }

  private async put(id: ID, content: Content, step?: string): Promise<boolean> {
    const p = this.engine.current, l = p?.layer(id);
    if (!l?.smart || !isArtwork(l)) return false;
    await Promise.all([this.prepare(content), this.prepare(l.smart)]);
    const now = this.painter({ ...l.smart, ...content }), was = this.painter(l.smart);
    if (this.engine.current !== p || !now) return false;
    return this.engine.setArtwork(id, content, was ? { x: now.width / was.width, y: now.height / was.height } : undefined, step);
  }
}
