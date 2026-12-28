import { Raster, linkFrame, linkPixels, linkable, toBlob, type Engine, type ID, type Layer, type Project, type SmartOriginal } from '../engine';
import type { LinkReturn } from '../engine/link-ops';
import { isArtwork } from '../engine/vector-art';
import { ApiError, serviceDown } from '../io/api';
import { tf } from '../io/bridge';
import { fileName, link, takes, type LinkApp, type LinkBack, type LinkFile, type LinkOutgoing, type LinkParcel } from '../io/form-link';
import { decodeImage, rasteriseSvg, svgSize } from '../io/images';
import { allShapes, documentSvg, layerSvg, plainShape } from '../io/link-svg';
import { readPsdFile, readPsdFlat } from '../io/psd';
import { svgSource, svgToShapes, type SvgLayers } from '../io/svg-layers';
import { Told, type Command, type Commands } from './commands';
import type { MenuItem } from './menu';
import { onLanguage, t } from './i18n';
import { toast } from './toast';
import type { VectorArtwork } from './vector-art';

const POLL_MS = 5000, HIDDEN_POLL_MS = 30000, OPEN_WAIT_MS = 90000;
/** What the family's vector apps take, for one that is installed and has not run with Send To yet, so has not said so itself. */
const EXPECTED: Record<string, LinkApp['accepts']> = {
  formdesign: [{ kind: 'vector', formats: ['svg'] }, { kind: 'picture', formats: ['png', 'psd'] }],
  formpath: [{ kind: 'vector', formats: ['svg', 'fpth'] }],
};
type What = 'document' | 'layer';
export type How = 'open' | 'layer' | 'replace' | 'decline';
/** Work that came from another app and may go back to it: the address, and the form it came in. */
interface Origin { back: LinkBack; name: string; format: string; title: string }

export interface FormLinkDeps {
  engine: Engine;
  commands: Commands;
  artwork(): VectorArtwork;
  /** The flattened document as a PNG, and with its layers as a PSD. */
  flatPng(): Promise<Blob>;
  layeredPsd(): Promise<Blob>;
  /** Opens files as documents, as File > Open does. */
  openFiles(files: File[]): Promise<void>;
  /** A new document of editable shape layers from an SVG, and the same layers added to the document in view. */
  openSvg(text: string, name: string): Promise<void>;
  addSvg(parsed: SvgLayers): Promise<void>;
  /** The apps changed, so the menus that list them are built again. */
  onApps(): void;
}

const message = (err: unknown): string => (err instanceof Error && err.message ? err.message : t('Something went wrong.'));
const extensionless = (name: string): string => name.replace(/\.[a-z0-9]{1,5}$/i, '');
const PREFER: Record<'open' | 'layer', readonly string[]> = { open: ['fpth', 'svg', 'psd', 'tiff', 'png'], layer: ['fpth', 'svg', 'png', 'tiff', 'psd'] };
const DRAWN: readonly string[] = ['svg', 'fpth'];

/** File > Send To, Send To on a layer, the notice for work another Form app sent, and Send Back. Built on the engine's
 *  formlink routes; a parcel is opened only when the person says so in its notice (or approves an agent's request). */
export class FormLink {
  private apps: LinkApp[] = [];
  private waiting: LinkParcel[] = [];
  private off = false;
  private timer = 0;
  private busy = false;
  private readonly told = new Map<string, () => void>();
  private readonly made = new Set<string>();
  private readonly documents = new Map<ID, Origin>();
  private readonly layers = new Map<ID, Origin>();

  constructor(private readonly deps: FormLinkDeps) {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.soon(0); });
    onLanguage(() => this.deps.onApps());
    this.soon(1500);
  }

  // The apps and the menus ------------------------------------------------------------------------------------------

  private soon(ms: number): void { window.clearTimeout(this.timer); if (!this.off) this.timer = window.setTimeout(() => void this.tick(), ms); }

  private async tick(): Promise<void> {
    if (!serviceDown() && !this.busy) {
      this.busy = true;
      try {
        await this.refreshApps();
        if (!this.off) await this.refreshInbox();
      } catch { /* asked again at the next look */ } finally { this.busy = false; }
    }
    this.soon(document.hidden ? HIDDEN_POLL_MS : POLL_MS);
  }

  async refreshApps(): Promise<LinkApp[]> {
    const found = await link.apps();
    if (found === null) { this.off = true; return this.apps; }
    const next = found.map((a) => (!a.ready && a.installed && EXPECTED[a.app] ? { ...a, accepts: EXPECTED[a.app], name: a.name === a.app ? a.app.replace(/^form(.)/, (_, c: string) => `Form${c.toUpperCase()}`) : a.name } : a))
      .filter((a) => takes(a, 'vector', 'svg') || takes(a, 'picture', 'png') || takes(a, 'picture', 'psd'))
      .sort((a, b) => Number(b.running) - Number(a.running) || a.name.localeCompare(b.name));
    const key = (list: LinkApp[]): string => JSON.stringify(list.map((a) => [a.app, a.name, a.running, a.accepts]));
    if (key(next) === key(this.apps)) return this.apps;
    this.apps = next;
    this.syncCommands();
    return next;
  }

  private syncCommands(): void {
    const { commands } = this.deps, want = new Set(this.apps.flatMap((a) => [`link-to-${a.app}`, `link-layer-to-${a.app}`]));
    for (const id of [...this.made]) if (!want.has(id)) { commands.remove(id); this.made.delete(id); }
    for (const { app } of this.apps) for (const what of ['document', 'layer'] as const) {
      const id = `${what === 'document' ? 'link-to' : 'link-layer-to'}-${app}`;
      if (this.made.has(id)) continue;
      this.made.add(id);
      const now = (): LinkApp | undefined => this.apps.find((a) => a.app === app);
      const cmd: Command = {
        id, group: 'File', label: () => { const a = now(); return !a ? app : a.running ? a.name : `${a.name} (${t('Open First')})`; },
        description: `Sends the ${what === 'document' ? 'document' : 'active layer'} to ${now()?.name ?? app}, which asks its person before opening it.`,
        when: `Use when ${now()?.name ?? app} should go on with this ${what === 'document' ? 'document' : 'layer'}.`,
        risky: true, enabled: () => this.can(app, what), run: () => this.fromMenu(() => this.send(app, what)),
      };
      commands.add(cmd);
    }
    this.deps.onApps();
  }

  /** The Send To submenu for the document or the active layer: the apps that take it, running ones first. */
  menu(what: What): MenuItem[] {
    if (this.off) return [];
    const ids = this.apps.filter((a) => this.what(a, what) !== null).map((a) => `${what === 'document' ? 'link-to' : 'link-layer-to'}-${a.app}`);
    return [{ label: 'Send To', items: ids.length ? ids : ['link-none'] }];
  }

  private can(app: string, what: What): boolean { const a = this.apps.find((x) => x.app === app); return !!a && this.what(a, what) !== null; }

  /** The form the document or the active layer goes to `a` in; null when that app takes neither. */
  private what(a: LinkApp, what: What): 'svg' | 'psd' | 'png' | null {
    const p = this.deps.engine.current;
    if (!p) return null;
    if (what === 'layer') {
      const l = p.activeLayer;
      if (!l || (!l.isGroup && !linkable(l))) return null;
      return !l.isGroup && this.vectorLayer(l) && takes(a, 'vector', 'svg') ? 'svg' : takes(a, 'picture', 'png') ? 'png' : null;
    }
    if (takes(a, 'vector', 'svg') && allShapes(this.deps.engine)) return 'svg';
    return this.plainColour(p) && !p.doc.layers.some((l) => l.tiled) && takes(a, 'picture', 'psd') ? 'psd' : takes(a, 'picture', 'png') ? 'png' : null;
  }

  private plainColour(p: Project): boolean { return (p.doc.mode ?? 'rgb') === 'rgb' && (p.doc.depth ?? 8) === 8; }
  private vectorLayer(l: Layer): boolean { return this.svgOf(l) !== null || this.bare(l); }
  /** Its own shape, whatever mask, effects or clipping stay behind on the layer. */
  private bare(l: Layer): l is Layer & { vector: NonNullable<Layer['vector']> } { return plainShape({ ...l, mask: null, vectorMask: null, effects: null, clipId: null, blendIf: null, fill: 1 }); }
  private svgOf(l: Layer): SmartOriginal | null { return isArtwork(l) ? l.smart?.original ?? null : null; }

  /** The layer's file, and for vector artwork going to an app that takes one, its document beside the SVG. */
  private async layerFiles(l: Layer, format: string, to: LinkApp | undefined): Promise<LinkFile[]> {
    const file = await this.layerFile(l, format), doc = format === 'svg' && isArtwork(l) && to && takes(to, 'vector', 'svg', 'fpth') ? await this.deps.artwork().projectOf(l) : null;
    return doc ? [file, { name: fileName(l.name, 'fpth'), format: 'fpth', blob: doc }] : [file];
  }

  // Sending ---------------------------------------------------------------------------------------------------------

  async fromMenu(run: () => Promise<unknown>): Promise<unknown> {
    try { return await run(); } catch (err) {
      if (!(err instanceof Told)) toast(message(err), 'error');
      throw new Told(message(err));
    }
  }

  private async layerFile(l: Layer, format: string): Promise<LinkFile> {
    const { engine } = this.deps, svg = format === 'svg' ? this.svgOf(l) : null;
    if (svg) return { name: fileName(l.name, 'svg'), format: 'svg', blob: new Blob([svg.data.slice()], { type: 'image/svg+xml' }) };
    const frame = linkFrame(l);
    if (format === 'svg' && frame && this.bare(l)) return { name: fileName(l.name, 'svg'), format: 'svg', blob: new Blob([layerSvg(l, frame)], { type: 'image/svg+xml' }) };
    let surface = l.isGroup ? engine.renderGroupAlone(l.id) : l.smart ? l.smart.source.canvas : frame ? linkPixels(l, frame) : null;
    if (l.isGroup && surface) {
      const b = engine.contentBounds(l.id);
      if (b) { const cut = new Raster(Math.max(1, Math.ceil(b.x + b.w) - Math.floor(b.x)), Math.max(1, Math.ceil(b.y + b.h) - Math.floor(b.y))); cut.ctx.drawImage(surface as CanvasImageSource, -Math.floor(b.x), -Math.floor(b.y)); surface = cut.canvas; }
    }
    if (!surface) throw new Error(t('This layer has nothing to send.'));
    return { name: fileName(l.name, 'png'), format: 'png', blob: await toBlob(surface, 'image/png') };
  }

  private async documentFile(p: Project, format: string): Promise<LinkFile> {
    const { deps } = this;
    const blob = format === 'svg' ? new Blob([await documentSvg(deps.engine)], { type: 'image/svg+xml' }) : format === 'psd' ? await deps.layeredPsd() : await deps.flatPng();
    return { name: fileName(p.name, format), format, blob };
  }

  /** Sends the document or the active layer to `app`, opening it first when it is installed and closed. */
  async send(app: string, what: What): Promise<{ to: string; what: What; format: string; waits: boolean }> {
    const { engine } = this.deps, a = this.apps.find((x) => x.app === app) ?? (await this.refreshApps()).find((x) => x.app === app), p = engine.current;
    if (!a) throw new Error(this.apps.length ? tf('No Form app called {app} was found. These can take this: {names}.', { app, names: this.apps.map((x) => x.app).join(', ') }) : t('No other Form app was found on this computer.'));
    const format = this.what(a, what), l = p?.activeLayer;
    if (!p || format === null || (what === 'layer' && !l)) throw new Error(tf('{app} does not take this.', { app: a.name }));
    const files = await engine.task(async () => (what === 'layer' ? this.layerFiles(l as Layer, format, a) : [await this.documentFile(p, format)]));
    const back = what === 'layer' ? (linkable(l as Layer) ? { app: 'formvis', document: p.id, object: (l as Layer).id } : null) : this.plainColour(p) ? { app: 'formvis', document: p.id, object: '' } : null;
    const parcel: LinkOutgoing = { kind: format === 'svg' ? 'vector' : 'picture', title: what === 'layer' ? (l as Layer).name : p.name, files, back };
    if (a.ready) await link.send(a.app, parcel);
    if (!a.running) {
      toast(tf('Opening {app}...', { app: a.name }));
      try { await link.openApp(a.app); } catch (err) { if (!a.ready) throw err; toast(`${tf('The work waits for {app}.', { app: a.name })} ${message(err)}`, 'info'); return { to: a.app, what, format, waits: true }; }
      if (!a.ready) { await this.untilReady(a, parcel); await link.send(a.app, parcel); }
    }
    toast(a.running || !a.ready ? tf('Sent to {app}, which asks before it opens it.', { app: a.name }) : tf('Sent. {app} asks about it once it is open.', { app: a.name }));
    return { to: a.app, what, format, waits: !a.running };
  }

  private async untilReady(a: LinkApp, parcel: LinkOutgoing): Promise<void> {
    for (const end = Date.now() + OPEN_WAIT_MS; Date.now() < end;) {
      await new Promise((ok) => window.setTimeout(ok, 1500));
      const now = (await link.apps())?.find((x) => x.app === a.app);
      if (now?.ready && now.running) { if (takes(now, parcel.kind, ...parcel.files.map((f) => f.format))) return; break; }
    }
    throw new Error(tf('{app} did not say it takes work from other apps. FormPortal may have a newer version.', { app: a.name }));
  }

  // Receiving -------------------------------------------------------------------------------------------------------

  private nameOf(app: string): string { return this.apps.find((a) => a.app === app)?.name ?? app.replace(/^form(.)/, (_, c: string) => `Form${c.toUpperCase()}`); }

  private async refreshInbox(): Promise<void> {
    this.waiting = await link.inbox();
    for (const [id, close] of [...this.told]) if (!this.waiting.some((p) => p.id === id)) { close(); this.told.delete(id); }
    for (const p of this.waiting) if (!this.told.has(p.id)) this.tell(p);
  }

  parcels(): readonly LinkParcel[] { return this.waiting; }

  /** Shows a notice for everything that still waits, those put aside included. */
  async showWaiting(): Promise<LinkParcel[]> {
    for (const close of this.told.values()) close();
    this.told.clear();
    await this.refreshInbox();
    if (!this.waiting.length) toast('Nothing is waiting from other Form apps.');
    return this.waiting;
  }

  /** Where an answer belongs: the document, and the layer in it when it names one; null when either is gone. */
  private home(p: LinkParcel): { project: Project; layer: Layer | null } | null {
    if (!p.returned || !p.back) return null;
    const { document: doc, object } = p.back, all = this.deps.engine.projects;
    if (!object) { const project = all.find((q) => q.id === doc); return project && this.plainColour(project) ? { project, layer: null } : null; }
    const project = [...all].sort((a, b) => Number(b.id === doc) - Number(a.id === doc)).find((q) => q.layer(object)), layer = project?.layer(object);
    return project && layer && linkable(layer) ? { project, layer } : null;
  }

  private tell(p: LinkParcel): void {
    const from = this.nameOf(p.from), title = p.title || p.files[0]?.name || '', at = this.home(p);
    const text = !p.returned ? tf('{app} sent "{title}".', { app: from, title })
      : at ? tf('{app} sent back "{title}".', { app: from, title })
      : tf('{app} sent back "{title}", but what it came from is no longer open.', { app: from, title });
    const act = (label: string, how: How): { label: string; run: () => void } => ({ label: t(label), run: () => { void this.fromMenu(() => this.answer(p.id, how)).catch(() => undefined); } });
    this.told.set(p.id, toast(text, 'info', { ms: 0, actions: [
      ...(at ? [act(at.layer ? 'Replace Layer' : 'Replace Document', 'replace')] : []),
      act('Open', 'open'), ...(this.deps.engine.current ? [act('Place as Layer', 'layer')] : []), act('Decline', 'decline'),
    ] }));
  }

  /** Does what the person chose with a waiting parcel; it is deleted once it is open, and waits again when that fails. */
  async answer(id: string, how: How): Promise<{ id: string; how: How }> {
    const { engine } = this.deps, seen = this.waiting.find((p) => p.id === id) ?? (await link.inbox()).find((p) => p.id === id);
    if (!seen) throw new Error(t('That work was already opened or removed.'));
    this.told.get(id)?.();
    this.told.set(id, () => undefined);
    if (how === 'decline') { await link.drop(id); this.waiting = this.waiting.filter((p) => p.id !== id); return { id, how }; }
    let held: LinkParcel | null = null;
    try {
      held = await link.take(id);
      const home = how === 'replace' ? this.home(held)?.layer : null;
      const order = PREFER[how === 'layer' || home ? 'layer' : 'open'].filter((f) => f !== 'fpth' || !home || isArtwork(home)), format = order.find((f) => held?.files.some((x) => x.format === f));
      if (!format) throw new Error(tf('formvis cannot open this kind of work ({formats}).', { formats: held.files.map((f) => f.format).join(', ') }));
      const picks = held.files.flatMap((f, i) => (f.format === format ? [i] : [])), files: File[] = [];
      for (const i of how === 'replace' ? picks.slice(0, 1) : picks) files.push(await link.file(held, i));
      if (how === 'replace') await engine.task(() => this.replace(held as LinkParcel, files[0], format));
      else for (const f of files) await this.bring(held, f, format, how);
    } catch (err) {
      if (held) await link.release(id).catch(() => undefined);
      this.told.delete(id);
      throw err;
    }
    await link.drop(id).catch(() => undefined);
    this.waiting = this.waiting.filter((p) => p.id !== id);
    return { id, how };
  }

  private async bring(p: LinkParcel, f: File, format: string, how: 'open' | 'layer'): Promise<void> {
    const { engine } = this.deps, title = p.files.length > 1 ? extensionless(f.name) : p.title || extensionless(f.name);
    const origin: Origin | null = p.back && !p.returned ? { back: p.back, name: this.nameOf(p.from), format, title } : null;
    if (how === 'open') {
      const before = new Set(engine.projects.map((q) => q.id));
      if (format === 'svg') await this.deps.openSvg(await svgSource(f), title); else await this.deps.openFiles([f]);
      const fresh = engine.projects.find((q) => !before.has(q.id));
      if (!fresh) throw new Error(tf('"{title}" could not be opened here. It still waits.', { title }));
      if (origin) this.documents.set(fresh.id, origin);
      return;
    }
    const was = engine.current?.doc.layers.length ?? 0, got = format === 'fpth' ? null : await this.pixels(f, format);
    if (!got) await engine.task(() => this.deps.artwork().placeFile(new File([f], `${title.replace(/[\\/]/g, ' ')}.fpth`)));
    else engine.placeEmbedded(got.raster, title, got.svg ?? { name: f.name, mime: f.type, data: new Uint8Array(await f.arrayBuffer()) });
    const layer = engine.current?.activeLayer;
    if (!layer || (engine.current?.doc.layers.length ?? 0) <= was) throw new Error(tf('"{title}" could not be opened here. It still waits.', { title }));
    if (origin) this.layers.set(layer.id, origin);
  }

  /** A file's pixels; an SVG `scale` times the size it declares, with its source and the one shape it is, when it is one. */
  private async pixels(f: File, format: string, scale = 1): Promise<LinkReturn> {
    if (format === 'psd') {
      const { doc } = await readPsdFlat(f), r = doc.layers.find((l) => l.raster)?.raster;
      if (!r) throw new Error(t('That picture could not be read.'));
      return { raster: r };
    }
    if (format !== 'svg') { const img = await decodeImage(f, f.name); return { raster: Raster.from(img.source, img.width, img.height) }; }
    const text = await svgSource(f), size = (await svgSize(new Blob([text]))) ?? { width: 1024, height: 1024 };
    const img = await rasteriseSvg(new Blob([text], { type: 'image/svg+xml' }), f.name, Math.max(1, Math.round(size.width * scale)));
    const parsed = svgToShapes(text), s = parsed.shapes[0];
    const one = parsed.shapes.length === 1 && !parsed.texts.length && !parsed.pictures.length && !parsed.skipped && s.opacity === 1 && !s.blend;
    return { raster: Raster.from(img.source, img.width, img.height), svg: { name: f.name, mime: 'image/svg+xml', data: new TextEncoder().encode(text) },
      shape: one ? { path: s.path, style: { fill: s.fill, stroke: s.stroke, ...(s.gradient ? { gradient: s.gradient } : {}) } } : null };
  }

  /** An answer put where it came from, as one undo step. */
  private async replace(p: LinkParcel, f: File, format: string): Promise<void> {
    const { engine } = this.deps, at = this.home(p), step = tf('Return from {app}', { app: this.nameOf(p.from) });
    if (!at) throw new Error(t('What this came from is no longer open: use Open or Place as Layer.'));
    if (at.layer && DRAWN.includes(format) && isArtwork(at.layer) && engine.artMode) {
      if (at.layer.locks?.all || at.layer.locks?.pixels) throw new Error(`${at.layer.name} is locked: unlock it, then replace it.`);
      if (engine.current !== at.project) engine.switchTo(at.project.id);
      if (!(await this.deps.artwork().replaceFile(at.layer.id, f, step))) throw new Error(tf('"{title}" could not be opened here. It still waits.', { title: p.title }));
      engine.selectLayer(at.layer.id);
      return;
    }
    if (at.layer) {
      // An SVG smart layer is drawn at its own size, so an answer is drawn at the same scale.
      const s = at.layer.smart, sent = s?.original?.mime === 'image/svg+xml' ? await svgSize(new Blob([s.original.data.slice()])) : null, k = s && sent ? s.source.width / sent.width : 1;
      let got = await this.pixels(f, format, k);
      if (format !== 'svg' && s && sent && Math.abs(got.raster.width / sent.width - 1) < Math.abs(got.raster.width / s.source.width - 1)) {
        const r = new Raster(Math.max(1, Math.round(got.raster.width * k)), Math.max(1, Math.round(got.raster.height * k)));
        r.ctx.imageSmoothingQuality = 'high'; r.ctx.drawImage(got.raster.canvas as CanvasImageSource, 0, 0, r.width, r.height); r.touch();
        got = { raster: r };
      }
      if (engine.current !== at.project) engine.switchTo(at.project.id);
      if (!engine.replaceFromLink(at.project, at.layer.id, got, step)) throw new Error(tf('"{title}" could not be opened here. It still waits.', { title: p.title }));
      engine.selectLayer(at.layer.id);
      return;
    }
    const q = at.project, parsed = format === 'svg' ? svgToShapes(await svgSource(f)) : null, read = format === 'psd' ? (await readPsdFile(f)).doc : null, flat = !parsed && !read ? await this.pixels(f, format) : null;
    if (read && ((read.mode ?? 'rgb') !== 'rgb' || (read.depth ?? 8) !== 8)) throw new Error(t('This came back in another colour mode or bit depth: use Open.'));
    if (engine.current !== q) engine.switchTo(q.id);
    engine.settle();
    const before = q.doc, active = q.activeId;
    q.history.begin(step, q.snapshot());
    try {
      const size = parsed ?? read ?? (flat as LinkReturn).raster, width = Math.max(1, Math.round(size.width)), height = Math.max(1, Math.round(size.height));
      q.doc = { ...q.doc, width, height, layers: read ? read.layers : [] };
      q.activeId = read ? read.layers[read.layers.length - 1]?.id ?? null : null;
      q.selectedIds = new Set(q.activeId ? [q.activeId] : []);
      if (parsed) await this.deps.addSvg(parsed);
      else if (flat) engine.insertRasterLayer(flat.raster, p.title || q.name, 0, 0, {}, step);
      if (!q.doc.layers.length) throw new Error(t('What came back is empty.'));
      q.history.end(q.snapshot());
    } catch (err) {
      q.history.rollback();
      q.doc = before; q.activeId = active; q.selectedIds = new Set(active ? [active] : []);
      throw err;
    } finally { for (const k of ['doc', 'selection', 'active', 'history', 'render', 'projects'] as const) engine.emit(k, null); }
  }

  // Sending back ----------------------------------------------------------------------------------------------------

  /** What Send Back would return: the active layer when it came as one, else the document. */
  private origin(): { origin: Origin; layer: Layer | null } | null {
    const p = this.deps.engine.current, l = p?.activeLayer;
    if (!p) return null;
    const own = l ? this.layers.get(l.id) : undefined;
    if (l && own) return { origin: own, layer: l };
    const doc = this.documents.get(p.id);
    return doc ? { origin: doc, layer: null } : null;
  }

  /** The artwork layer that is all a document opened from a drawing shows, so the drawing itself goes back and not its picture. */
  private onlyArtwork(p: Project, o: Origin): Layer | null {
    const shown = DRAWN.includes(o.format) ? p.doc.layers.filter((l) => l.visible && (l.isGroup || l.adjustment || this.deps.engine.contentBounds(l.id))) : [], l = shown[0];
    return shown.length === 1 && isArtwork(l) && l.opacity === 1 && l.blend === 'normal' && !l.mask && !l.vectorMask && !l.effects ? l : null;
  }

  canReturn(): boolean { return this.origin() !== null; }
  returnLabel(): string { const o = this.origin(); return o ? tf('Send Back to {app}', { app: o.origin.name }) : 'Send Back'; }

  async sendBack(): Promise<{ to: string; format: string }> {
    const { engine } = this.deps, p = engine.current, found = this.origin();
    if (!p || !found) throw new Error(t('Nothing here came from another Form app.'));
    const { origin } = found, layer = found.layer ?? this.onlyArtwork(p, origin);
    const drawn = DRAWN.includes(origin.format), format = layer ? (drawn && this.vectorLayer(layer) ? 'svg' : 'png') : drawn ? 'svg' : origin.format === 'psd' && this.plainColour(p) ? 'psd' : 'png';
    const files = await engine.task(async () => (layer ? this.layerFiles(layer, format, this.apps.find((a) => a.app === origin.back.app)) : [await this.documentFile(p, format)]));
    try { await link.answer({ kind: format === 'svg' ? 'vector' : 'picture', title: origin.title, files, back: origin.back }); } catch (err) {
      if (err instanceof ApiError && err.status === 404) throw new Error(tf('{app} is not on this computer any more.', { app: origin.name }));
      throw err;
    }
    toast(tf('Sent back to {app}.', { app: origin.name }));
    return { to: origin.back.app, format };
  }
}
