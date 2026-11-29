import { Raster, type Engine } from '../../engine';
import { bridgeFile, bridgeGenerator, bridgeHandshake, bridgeReadiness, bridgeRun, bridgeWorkflows, firstOutput, followJob, jobState, mediaSlots, readinessWords,
  tf, type BridgeJob, type BridgePreview, type BridgeSlot, type BridgeWorkflow, type SlotValues } from '../../io/bridge';
import { t } from '../i18n';
import { withCropStitch } from '../../io/crop-stitch-run';
import { Dialog } from '../dialogs';
import { el, reserve, setClass, setDisabled, setHidden, setText, swapMedia } from '../dom';
import { loadPrefs } from '../prefs';
import { imagesFor, toPng } from './send-to';
import { cappedFill, stoppable, stoppableFill } from './generate-image';

type Kind = 'fill' | 'picture' | 'select' | 'caption';

/** What an agent's run of a task left behind. */
export interface Landed { workflow: string; landed: 'layer' | 'document' | 'selection' | 'prompt'; text?: string; width?: number; height?: number; job?: string; seed?: number; cached?: boolean }

interface SlotField { slot: BridgeSlot; read: () => unknown; write: (v: unknown) => void }
interface Form { root: HTMLElement; fields: SlotField[] }

const MAX_SEED = 2 ** 53 - 1;
const randomSeed = (): number => Math.floor(Math.random() * 2 ** 31);

/** What a workflow does with the picture and where its answer lands. */
export function bridgeKind(w: BridgeWorkflow): Kind {
  const kinds = new Set(w.outputs.map((o) => o.kind));
  if (kinds.has('text') && !kinds.has('image')) return 'caption';
  if ((kinds.has('mask') || kinds.has('matte')) && !kinds.has('image')) return 'select';
  return mediaSlots(w).mask ? 'fill' : 'picture';
}

/** Generate > Guided Comfy Task (2.9.0): one of the FormBridge pack's still workflows run on the picture, with its
 *  readiness in plain words, a form built from its slots, progress and preview, Retry with another seed and Cancel.
 *  A fill lands as a layer masked to the selection through crop-stitch, a found mask becomes the selection, and a
 *  caption fills the prompt. */
export class BridgeRunDialog extends Dialog {
  private readonly pick = el<HTMLSelectElement>('<select class="cv-input" aria-label="Task" data-automation-id="bridge-workflow"></select>');
  private readonly about = el('<p class="cv-note"></p>');
  private readonly ready = el('<p class="cv-note" role="status" data-automation-id="bridge-readiness"></p>');
  private readonly forms = el('<div class="cv-panel-section"></div>');
  private readonly area = el('<p class="cv-note"></p>');
  private readonly fill = el('<i></i>');
  private readonly bar = el('<div class="cv-run-bar" role="progressbar" aria-label="Task progress" aria-valuemin="0" aria-valuemax="100"></div>');
  private readonly preview = el<HTMLImageElement>('<img alt="Preview" data-automation-id="bridge-preview">');
  private readonly status = el('<p class="cv-note cv-run-status" role="status" data-automation-id="bridge-status"></p>');
  private readonly go: HTMLButtonElement;
  private readonly again: HTMLButtonElement;
  private readonly stopBtn: HTMLButtonElement;
  private readonly built = new Map<string, Form>();
  private workflows: BridgeWorkflow[] = [];
  private listed = '';
  private job: string | null = null;
  private stopped = false;
  private running = false;
  private ticket = 0;
  private prompt = '';

  constructor(private readonly engine: Engine, private readonly toast: (text: string) => void) {
    super('Guided Comfy Task', 440);
    const row = (label: string, c: HTMLElement): HTMLElement => { const r = el(`<label class="cv-dialog-row"><span>${label}</span></label>`); r.append(c); return r; };
    this.bar.append(this.fill);
    reserve(this.bar, { height: 6 });
    this.bar.style.visibility = 'hidden';
    reserve(this.forms, { minHeight: 120 });
    reserve(this.ready, { minHeight: 36 });
    reserve(this.status, { minHeight: 36 });
    reserve(this.preview, { width: 256, height: 256 });
    this.preview.style.objectFit = 'contain';
    this.preview.style.visibility = 'hidden';
    this.body.append(row(t('Task'), this.pick), this.about, this.ready, this.forms, this.area, this.bar, this.preview, this.status);
    this.pick.addEventListener('change', () => void this.choose());
    this.stopBtn = this.button('Cancel', 'ghost', () => this.cancel());
    this.stopBtn.dataset.automationId = 'bridge-cancel';
    this.again = this.button('Retry with another seed', '', () => void this.run(true));
    this.again.dataset.automationId = 'bridge-retry';
    this.go = this.button('Run', 'primary', () => void this.run(false));
    this.go.dataset.automationId = 'bridge-run';
    this.paintBusy();
  }

  private get target(): string { return loadPrefs().comfyuiUrl; }
  private get chosen(): BridgeWorkflow | undefined { return this.workflows.find((w) => w.id === this.pick.value); }

  async show(params: { workflow?: unknown; slots?: unknown; start?: unknown } = {}): Promise<boolean | Landed> {
    const strict = params.start === true;
    const fail = (text: string): false => { if (strict) throw new Error(text); return false; };
    if (!this.engine.current) return fail(t('Open or create a picture first.'));
    if (strict && this.running) return fail(t('A guided Comfy task is already running.'));
    const tk = ++this.ticket;
    this.open();
    if (!this.running) setText(this.status, t('Asking ComfyUI...'));
    const h = await bridgeHandshake(this.target);
    if (tk !== this.ticket) return fail(t('Another request replaced this one.'));
    if (!h.installed || h.message) { const m = h.message ?? t('ComfyUI could not be reached.'); this.offline(m); return fail(m); }
    try { this.workflows = (await bridgeWorkflows(this.target)).filter((w) => w.media !== 'video'); } catch (err) { const m = err instanceof Error ? err.message : t('The tasks could not be listed.'); this.offline(m); return fail(m); }
    if (tk !== this.ticket) return fail(t('Another request replaced this one.'));
    this.list();
    if (typeof params.workflow === 'string') {
      if (!this.workflows.some((w) => w.id === params.workflow)) { const m = tf('ComfyUI offers no task {id}.', { id: params.workflow }); setText(this.status, m); return fail(m); }
      this.pick.value = params.workflow;
    } else if (strict) return fail(t('Name the task to run (workflow), for example still.erase.'));
    await this.choose();
    if (params.slots && typeof params.slots === 'object') { const f = this.form(); for (const x of f?.fields ?? []) if (x.slot.name in (params.slots as SlotValues)) x.write((params.slots as SlotValues)[x.slot.name]); }
    if (!this.running) {
      const vars = { url: this.target, pack: h.pack?.name ?? '', packv: h.pack?.version ?? '', device: h.device?.name ?? '' };
      setText(this.status, tf(h.pack && h.device?.name ? 'ComfyUI at {url} with {pack} {packv} on {device}.' : h.pack ? 'ComfyUI at {url} with {pack} {packv}.' : 'ComfyUI at {url}.', vars));
    }
    if (strict) return this.run(false, true) as Promise<Landed>;
    return true;
  }

  private offline(text: string): void {
    setText(this.status, text);
    setText(this.ready, '');
    setDisabled(this.go, true);
    setDisabled(this.again, true);
  }

  /** The task list, patched in place: options kept by id, the order of the pack's list. */
  private list(): void {
    const key = this.workflows.map((w) => `${w.id}:${w.version}:${w.ready}`).join('|');
    if (key === this.listed) return;
    this.listed = key;
    const was = this.pick.value, have = new Map([...this.pick.options].map((o) => [o.value, o]));
    for (const [id, o] of have) if (!this.workflows.some((w) => w.id === id)) o.remove();
    this.workflows.forEach((w, i) => {
      let o = have.get(w.id);
      if (!o) o = Object.assign(document.createElement('option'), { value: w.id });
      const label = w.ready === false ? tf('{title} (not ready)', { title: w.title }) : w.title;
      if (o.textContent !== label) o.textContent = label;
      if (this.pick.options[i] !== o) this.pick.insertBefore(o, this.pick.options[i] ?? null);
    });
    if ([...this.pick.options].some((o) => o.value === was)) this.pick.value = was;
  }

  private async choose(): Promise<void> {
    const w = this.chosen;
    for (const [id, f] of this.built) setHidden(f.root, id !== w?.id);
    if (!w) { setText(this.about, ''); this.offline(t('ComfyUI offers no still tasks.')); return; }
    setText(this.about, w.description || w.task);
    this.form();
    this.paintArea(w);
    setText(this.ready, t('Checking what this task needs...'));
    try {
      const r = await bridgeReadiness(this.target, w.id);
      if (this.pick.value !== w.id) return;
      const missing = readinessWords(r);
      setText(this.ready, missing.length ? missing.join(' ') : t('Ready to run.'));
      setClass(this.ready, 'is-error', missing.length > 0);
    } catch (err) { setText(this.ready, err instanceof Error ? err.message : t('What the task needs could not be checked.')); }
    this.paintBusy();
  }

  private paintArea(w: BridgeWorkflow): void {
    const sel = !!this.engine.current?.selection, k = bridgeKind(w);
    setText(this.area, t(k === 'fill' ? (sel ? 'The selection is the painted area; the result lands as a layer masked to it.' : 'Make a selection first: it marks the area the task paints.')
      : k === 'select' ? (sel ? 'The middle of the selection is the point the object is found from; the mask found becomes the selection.' : 'The mask found becomes the selection. Make a selection over the object to point at it, or name it.')
      : k === 'caption' ? 'The words found fill the prompt.'
      : 'The result lands as a layer, or as a new document when its size differs.'));
  }

  /** The form of the chosen task, built once per task and kept. */
  private form(): Form | undefined {
    const w = this.chosen;
    if (!w) return undefined;
    let f = this.built.get(w.id);
    if (!f) {
      f = { root: el('<div></div>'), fields: [] };
      for (const s of w.slots) { const x = this.slotField(s); if (x) { f.fields.push(x.field); f.root.append(x.row); } }
      this.built.set(w.id, f);
      this.forms.append(f.root);
    }
    for (const x of f.fields) if (x.slot.type === 'text' && x.slot.name === 'prompt' && this.prompt) x.write(this.prompt);
    return f;
  }

  private slotField(s: BridgeSlot): { row: HTMLElement; field: SlotField } | null {
    const row = el(`<label class="cv-dialog-row"><span></span></label>`), id = `bridge-slot-${s.name}`;
    setText(row.firstElementChild as HTMLElement, s.name.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()));
    if (s.description) row.title = s.description;
    const num = (step: string): HTMLInputElement => {
      const i = el<HTMLInputElement>(`<input class="cv-input" type="number" step="${step}">`);
      if (s.min !== undefined) i.min = String(s.min);
      if (s.max !== undefined) i.max = String(s.max);
      return i;
    };
    let field: SlotField;
    switch (s.type) {
      case 'text': {
        const i = el<HTMLTextAreaElement>('<textarea class="cv-input" rows="2"></textarea>');
        i.value = typeof s.default === 'string' ? s.default : '';
        if (s.name === 'prompt') i.addEventListener('input', () => { this.prompt = i.value; });
        row.append(i); i.dataset.automationId = id;
        field = { slot: s, read: () => i.value, write: (v) => { i.value = String(v ?? ''); } };
        break;
      }
      case 'int': case 'float': {
        const i = num(s.step !== undefined ? String(s.step) : s.type === 'int' ? '1' : 'any');
        if (typeof s.default === 'number') i.value = String(s.default);
        row.append(i); i.dataset.automationId = id;
        field = { slot: s, read: () => (i.value === '' ? undefined : s.type === 'int' ? Math.round(Number(i.value)) : Number(i.value)), write: (v) => { i.value = String(v ?? ''); } };
        break;
      }
      case 'seed': {
        const i = num('1');
        i.min = '-1'; i.max = String(MAX_SEED); i.placeholder = t('Random');
        if (typeof s.default === 'number' && s.default >= 0) i.value = String(s.default);
        row.append(i); i.dataset.automationId = id;
        field = { slot: s, read: () => (i.value === '' ? -1 : Math.round(Number(i.value))), write: (v) => { i.value = typeof v === 'number' && v >= 0 ? String(v) : ''; } };
        break;
      }
      case 'bool': {
        const i = el<HTMLInputElement>('<input type="checkbox">');
        i.checked = s.default === true;
        row.append(i); i.dataset.automationId = id;
        field = { slot: s, read: () => i.checked, write: (v) => { i.checked = v === true; } };
        break;
      }
      case 'choice': {
        const i = el<HTMLSelectElement>('<select class="cv-input"></select>');
        for (const c of s.choices ?? []) i.append(Object.assign(document.createElement('option'), { value: c, textContent: c }));
        if (typeof s.default === 'string') i.value = s.default;
        row.append(i); i.dataset.automationId = id;
        field = { slot: s, read: () => i.value, write: (v) => { if (typeof v === 'string') i.value = v; } };
        break;
      }
      case 'size': {
        const w = num('8'), h = num('8'), d = Array.isArray(s.default) ? s.default as number[] : [];
        if (d.length === 2) { w.value = String(d[0]); h.value = String(d[1]); }
        w.setAttribute('aria-label', t('Width')); h.setAttribute('aria-label', t('Height'));
        row.append(w, h); w.dataset.automationId = `${id}-w`; h.dataset.automationId = `${id}-h`;
        const side = (i: HTMLInputElement): number => Math.max(8, Math.round(Number(i.value) / 8) * 8);
        field = { slot: s, read: () => (w.value && h.value ? [side(w), side(h)] : undefined), write: (v) => { if (Array.isArray(v) && v.length === 2) { w.value = String(v[0]); h.value = String(v[1]); } } };
        break;
      }
      default: return null;
    }
    return { row, field };
  }

  /** The values of the form that go as JSON; media slots and points are filled by the run. */
  private values(again: boolean): SlotValues {
    const out: SlotValues = {};
    for (const x of this.form()?.fields ?? []) {
      if (again && x.slot.type === 'seed') x.write(randomSeed());
      const v = x.read();
      if (v !== undefined && v !== '') out[x.slot.name] = v;
    }
    return out;
  }

  private paintBusy(): void {
    const w = this.chosen;
    setDisabled(this.go, this.running || !w);
    setDisabled(this.again, this.running || !w || !w.slots.some((s) => s.type === 'seed'));
    setText(this.stopBtn, t(this.running ? 'Cancel' : 'Close'));
    this.bar.style.visibility = this.running ? 'visible' : 'hidden';
    if (!this.running) this.preview.style.visibility = 'hidden';
  }

  private heard = (j: BridgeJob, p?: BridgePreview): void => {
    setText(this.status, jobState(j));
    const pr = j.state === 'running' ? j.progress : undefined, pct = pr && pr.max > 0 ? Math.round((100 * pr.value) / pr.max) : -1;
    setClass(this.bar, 'is-wait', pct < 0);
    this.fill.style.width = pct >= 0 ? `${pct}%` : '';
    if (pct >= 0) this.bar.setAttribute('aria-valuenow', String(pct)); else this.bar.removeAttribute('aria-valuenow');
    if (p?.image && this.preview.src !== p.image) swapMedia(this.preview, p.image).then(() => { if (this.running) this.preview.style.visibility = 'visible'; }).catch(() => { /* a broken frame keeps the last one */ });
  };

  /** Runs the chosen task; `again` gives every seed a new value and asks for a fresh run. True when it landed. */
  private async run(again: boolean, strict = false): Promise<boolean | Landed> {
    const fail = (english: string): false => { const text = t(english); setText(this.status, text); if (strict) throw new Error(text); return false; };
    const w = this.chosen, p = this.engine.current;
    if (!p) return fail('Open or create a picture first.');
    if (!w) return fail('ComfyUI offers no still tasks.');
    if (this.running) return fail('A guided Comfy task is already running.');
    const k = bridgeKind(w), sel = p.selection, target = this.target;
    if (k === 'fill' && !sel) return fail('Make a selection first: it marks the area the task paints.');
    const slots = this.values(again), reuse = !again;
    const pts = w.slots.find((s) => s.type === 'points');
    if (pts && sel) slots[pts.name] = [[Math.round(sel.x + sel.w / 2), Math.round(sel.y + sel.h / 2)]];
    if (pts?.required && !sel) return fail('Make a selection over the object first: its middle is the point the object is found from.');
    this.running = true; this.stopped = false; this.last = null; this.lastJob = null;
    this.paintBusy();
    setText(this.status, t('Sending to ComfyUI...'));
    const heard = (j: BridgeJob, pv?: BridgePreview): void => { this.lastJob = j; this.heard(j, pv); };
    const opts = { reuse, heard, started: (id: string) => { this.job = id; }, stopped: () => this.stopped };
    try {
      let ok: boolean;
      if (k === 'fill') {
        const gen = bridgeGenerator(target, w, slots, opts);
        const fill = stoppableFill(() => withCropStitch(cappedFill((image, mask) => gen(image, mask))));
        const prompt = typeof slots.prompt === 'string' ? slots.prompt : '';
        let why = '';
        const placed = await this.engine.task(() => this.engine.generativeFill(prompt, async (image, mask) => { if (this.stopped) throw new Error('Cancelled.'); try { return await fill(image, mask); } catch (err) { why = err instanceof Error ? err.message : ''; throw err; } }));
        if (!placed) throw new Error(why || 'The result could not be placed.');
        this.landed('The result was added as a layer masked to the selection.', w, { landed: 'layer' });
        ok = true;
      } else {
        const flat = imagesFor(this.engine, 'flattened', 'comfyui', p.name)[0];
        if (!flat) throw new Error('There is no picture to send.');
        const picture = await toPng(flat.surface), m = mediaSlots(w), media: Record<string, Blob> = {};
        if (m.image) media[m.image.name] = picture;
        const started = await bridgeRun(target, w.id, slots, media, reuse);
        this.job = started.id;
        const job = started.state === 'done' ? started : await stoppable(() => followJob(target, started.id, heard, () => this.stopped));
        heard(job);
        if (this.engine.current?.id !== p.id) throw new Error('The task finished, but its document is no longer the active one.');
        ok = k === 'caption' ? await this.caption(target, job, w, slots) : k === 'select' ? await this.select(target, job, w, slots) : await this.picture(target, job, w, slots);
      }
      const last = this.last as Omit<Landed, 'workflow'> | null, j = this.lastJob as BridgeJob | null;
      if (!ok || !last) throw new Error('The task failed.');
      return strict ? { workflow: w.id, ...last, ...(j?.id ? { job: j.id } : {}), ...(j?.seed_used !== undefined ? { seed: j.seed_used } : {}), ...(j?.cached ? { cached: true } : {}) } : true;
    } catch (err) {
      return fail(err instanceof Error && err.message ? err.message : 'The task failed.');
    } finally {
      this.job = null; this.running = false;
      this.paintBusy();
    }
  }
  private last: Omit<Landed, 'workflow'> | null = null;
  private lastJob: BridgeJob | null = null;

  private landed(english: string, w: BridgeWorkflow, what: Omit<Landed, 'workflow'>): void {
    const text = t(english);
    setText(this.status, text);
    this.toast(`${w.title}: ${text}`);
    this.last = what;
  }

  private async caption(target: string, job: BridgeJob, w: BridgeWorkflow, slots: SlotValues): Promise<boolean> {
    const f = firstOutput(job, ['text']);
    if (!f) throw new Error('The task finished without any words.');
    const text = (await (await bridgeFile(target, f.file_id)).text()).trim();
    this.prompt = text;
    for (const form of this.built.values()) for (const x of form.fields) if (x.slot.type === 'text' && x.slot.name === 'prompt') x.write(text);
    this.onCaption(text);
    this.landed('The words found are in the prompt.', w, { landed: 'prompt', text });
    return true;
  }

  /** Hears the words a caption found; the app may pass them on to the Generate panel. */
  onCaption: (text: string) => void = () => {};

  private async select(target: string, job: BridgeJob, w: BridgeWorkflow, slots: SlotValues): Promise<boolean> {
    const f = firstOutput(job, ['mask', 'matte']), p = this.engine.current;
    if (!f || !p) throw new Error('The task finished without a mask.');
    const W = p.doc.width, H = p.doc.height, bmp = await createImageBitmap(await bridgeFile(target, f.file_id));
    const c = new OffscreenCanvas(W, H), g = c.getContext('2d') as OffscreenCanvasRenderingContext2D;
    g.drawImage(bmp, 0, 0, W, H);
    bmp.close();
    const px = g.getImageData(0, 0, W, H).data, data = new Uint8Array(W * H);
    for (let i = 0; i < data.length; i++) data[i] = px[i * 4];
    if (!data.some((v) => v > 0)) throw new Error('Nothing was found to select.');
    this.engine.applyRefinedSelection(data, 'selection');
    this.landed('The mask found is now the selection.', w, { landed: 'selection' });
    return true;
  }

  private async picture(target: string, job: BridgeJob, w: BridgeWorkflow, slots: SlotValues): Promise<boolean> {
    const f = firstOutput(job, ['image']), p = this.engine.current;
    if (!f || !p) throw new Error('The task finished without a picture.');
    const bmp = await createImageBitmap(await bridgeFile(target, f.file_id));
    let W = p.doc.width, H = p.doc.height, own = false;
    if ((bmp.width !== W || bmp.height !== H) && this.engine.newDocument(bmp.width, bmp.height, `${p.name} ${w.title}`)) { W = bmp.width; H = bmp.height; own = true; }
    const r = new Raster(W, H);
    r.ctx.drawImage(bmp, 0, 0, W, H);
    bmp.close();
    r.touch();
    const seed = job.seed_used !== undefined ? ` (seed ${job.seed_used})` : '';
    this.engine.insertRasterLayer(r, `${w.title}${seed}`, 0, 0, {}, w.title);
    this.landed(own ? tf('The result was added in a new {width} by {height} document.', { width: W, height: H }) : 'The result was added as a layer.', w, own ? { landed: 'document', width: W, height: H } : { landed: 'layer' });
    return true;
  }

  /** Cancel stops a running task in ComfyUI; with nothing running it closes the dialog. */
  private cancel(): void {
    if (!this.running) { this.close(); return; }
    this.stopped = true;
    setText(this.status, t('Cancelling...'));
  }

  close(): void {
    if (this.running) this.stopped = true;
    super.close();
  }
}
