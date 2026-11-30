import { api, ApiError } from './api';
import { t } from '../ui/i18n';

export function tf(key: string, vars: Record<string, string | number> = {}): string {
  let s = t(key);
  for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export type SlotType = 'text' | 'int' | 'float' | 'bool' | 'seed' | 'choice' | 'image' | 'media' | 'mask' | 'frames' | 'movie' | 'video' | 'points' | 'keyframes' | 'size';
export interface BridgeSlot { name: string; type: SlotType; required: boolean; default?: unknown; min?: number; max?: number; step?: number; choices?: string[]; description?: string }
export interface BridgeOutput { name: string; kind: 'image' | 'frames' | 'movie' | 'mask' | 'matte' | 'text'; description?: string }
export interface BridgeModel { folder: string; file: string; role?: string; size_mb?: number; gated?: boolean; source?: string; present?: boolean; place?: string }
export interface BridgeWorkflow { id: string; version: number; title: string; task: string; description: string; media: 'still' | 'video' | 'text'; slots: BridgeSlot[]; outputs: BridgeOutput[]; ready?: boolean }
export interface BridgeReadiness { ready: boolean; nodes: Array<{ class: string; present: boolean }>; packs: Array<{ name: string; present: boolean }>; models: BridgeModel[] }
export interface BridgeHandshake { installed: boolean; pack?: { name: string; version: string }; contract?: number[]; comfyui?: { version: string; minimum: string; supported: boolean }; supported?: boolean; memory_profile?: string; device?: { name: string; vram_mb?: number; ram_mb?: number }; message?: string }
export interface BridgeFile { file_id: string; name: string; bytes: number; frame?: number }
export interface BridgeJob {
  id: string; workflow: string; state: 'queued' | 'running' | 'done' | 'failed' | 'cancelled'; queue_position?: number;
  progress?: { value: number; max: number; node?: string }; seed_used?: number; cached?: boolean; retried?: boolean;
  outputs?: Array<{ name: string; kind: BridgeOutput['kind']; width?: number; height?: number; files: BridgeFile[] }>;
  error?: { code: string; message: string };
}
export interface BridgePreview { step: number; steps: number; image: string }

const STATUS_MS = 3000;
const NO_PACK = 'The Comfy-FormBridge-Suite pack is not installed in ComfyUI. Put it in ComfyUI\'s custom_nodes folder and restart ComfyUI.';

function words(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    const { code, info } = err as ApiError & { code?: string; info?: unknown };
    if (code === 'not_installed') return t(NO_PACK);
    if (code === 'not_ready' && info && typeof info === 'object' && 'ready' in info) return readinessWords(info as BridgeReadiness).join(' ');
    if (code === 'comfyui_too_old') return err.message || t('This ComfyUI is too old for the guided tasks.');
    if (code === 'unreachable') return err.message || t('ComfyUI could not be reached.');
    return err.message;
  }
  if (err instanceof DOMException && err.name === 'TimeoutError') return t('ComfyUI did not answer in time.');
  return err instanceof Error && err.message ? err.message : t(fallback);
}

export async function bridgeHandshake(target: string): Promise<BridgeHandshake> {
  try {
    const h = await api.bridgeGet<BridgeHandshake>('/handshake', { target }, STATUS_MS);
    if (!h.installed) return { ...h, message: h.message || t(NO_PACK) };
    if (h.supported === false || h.comfyui?.supported === false) return { ...h, message: h.message || (h.comfyui?.minimum ? tf('This ComfyUI is too old for the guided tasks: version {min} or later is needed.', { min: h.comfyui.minimum }) : t('This ComfyUI is too old for the guided tasks.')) };
    return h;
  } catch (err) { return { installed: false, message: words(err, 'ComfyUI could not be reached.') }; }
}

export async function bridgeWorkflows(target: string): Promise<BridgeWorkflow[]> {
  try { return (await api.bridgeGet<{ workflows: BridgeWorkflow[] }>('/workflows', { target })).workflows; }
  catch (err) { throw new Error(words(err, 'The tasks could not be listed.')); }
}

export async function bridgeReadiness(target: string, id: string): Promise<BridgeReadiness> {
  try { return await api.bridgeGet<BridgeReadiness>(`/workflows/${encodeURIComponent(id)}/readiness`, { target }, STATUS_MS); }
  catch (err) { throw new Error(words(err, 'What the task needs could not be checked.')); }
}

export function readinessWords(r: BridgeReadiness): string[] {
  if (r.ready) return [];
  const out: string[] = [];
  for (const p of r.packs) if (!p.present) out.push(tf('ComfyUI needs the node pack {name}.', { name: p.name }));
  const nodes = r.nodes.filter((n) => !n.present).map((n) => n.class);
  if (nodes.length) out.push(tf('ComfyUI is missing these nodes: {list}.', { list: nodes.join(', ') }));
  for (const m of r.models) {
    if (m.present) continue;
    const size = m.size_mb ? (m.size_mb >= 1024 ? `${(m.size_mb / 1024).toFixed(1)} GB` : `${Math.round(m.size_mb)} MB`) : '';
    const vars = { file: m.file, size, source: m.source ?? '', place: m.place || m.folder };
    out.push(tf(size && m.source ? 'Missing model {file} ({size}) from {source}: put it in {place}.' : size ? 'Missing model {file} ({size}): put it in {place}.' : m.source ? 'Missing model {file} from {source}: put it in {place}.' : 'Missing model {file}: put it in {place}.', vars)
      + (m.gated ? ` ${t('Accept its terms at the source before downloading.')}` : ''));
  }
  return out.length ? out : [t('ComfyUI cannot run this task yet.')];
}

export type SlotValues = Record<string, unknown>;

/** Queues a job: `media` maps each media slot to its picture, `slots` holds the other values. */
export async function bridgeRun(target: string, workflow: string, slots: SlotValues, media: Record<string, Blob | Blob[]>, reuse = true): Promise<BridgeJob> {
  const parts = Object.entries(media).flatMap(([slot, b]) => (Array.isArray(b) ? b.map((blob, i) => ({ field: slot, name: `${slot}-${String(i).padStart(5, '0')}.png`, blob })) : [{ field: slot, name: `${slot}.png`, blob: b }]));
  try { return (await api.bridgePost<{ job: BridgeJob }>('/run', { target, workflow, slots: JSON.stringify(slots), reuse: reuse ? 'true' : 'false' }, parts)).job; }
  catch (err) { throw new Error(words(err, 'The task could not be started.')); }
}

export async function bridgeJob(target: string, id: string): Promise<{ job: BridgeJob; preview?: BridgePreview }> {
  return api.bridgeGet<{ job: BridgeJob; preview?: BridgePreview }>(`/job/${encodeURIComponent(id)}`, { target }, STATUS_MS);
}

export async function bridgeCancel(target: string, id: string): Promise<void> {
  try { await api.bridgePost<{ job: BridgeJob }>(`/cancel/${encodeURIComponent(id)}`, { target }); } catch { /* it may have ended */ }
}

export const bridgeFile = (target: string, fileId: string): Promise<Blob> => api.bridgeFile(target, fileId);

export function jobFailure(j: BridgeJob): string {
  if (j.state === 'cancelled' || j.error?.code === 'cancelled') return t('The task was cancelled.');
  if (j.error?.code === 'out_of_memory') return t('ComfyUI ran out of memory, even after freeing it and trying once more. Try a smaller picture or selection.');
  return j.error?.message || t('ComfyUI stopped the task with an error.');
}

export function jobState(j: BridgeJob): string {
  if (j.state === 'queued') return j.queue_position ? tf('Queued in ComfyUI, {n} ahead.', { n: j.queue_position }) : t('Queued in ComfyUI.');
  const p = j.progress;
  if (j.state === 'running') return p && p.max > 0 ? tf(j.retried ? 'Running, step {value} of {max} (tried again after freeing memory).' : 'Running, step {value} of {max}.', { value: p.value, max: p.max }) : t('Running...');
  return j.cached ? t('Done: the same task ran before, so its result came back at once.') : t('Done.');
}

const POLL_MS = 1500;
const LONGEST_MS = 3_600_000;

/** Follows a job until it ends; `heard` gets each answer. Throws the failure in words; `stopped` cancels it in ComfyUI. */
export async function followJob(target: string, id: string, heard: (j: BridgeJob, preview?: BridgePreview) => void, stopped: () => boolean): Promise<BridgeJob> {
  let until = Date.now() + LONGEST_MS, misses = 0, seen = '';
  while (Date.now() < until) {
    await new Promise((ok) => setTimeout(ok, POLL_MS));
    if (stopped()) { await bridgeCancel(target, id); throw new Error(t('Cancelled.')); }
    let r: { job: BridgeJob; preview?: BridgePreview };
    try { r = await bridgeJob(target, id); misses = 0; } catch (err) { if (++misses >= 5) throw new Error(words(err, 'Lost touch with ComfyUI.')); continue; }
    heard(r.job, r.preview);
    if (r.job.state === 'done') return r.job;
    if (r.job.state === 'failed' || r.job.state === 'cancelled') throw new Error(jobFailure(r.job));
    const now = `${r.job.state}:${r.job.queue_position ?? ''}:${r.job.progress?.value ?? ''}:${r.job.progress?.max ?? ''}:${r.job.progress?.node ?? ''}:${r.preview?.step ?? ''}`;
    if (now !== seen) { seen = now; until = Date.now() + LONGEST_MS; }
  }
  await bridgeCancel(target, id);
  throw new Error(t('The task showed no progress for an hour, and was stopped.'));
}

export function outputFiles(j: BridgeJob, kinds: ReadonlyArray<BridgeOutput['kind']>): BridgeFile[] {
  for (const k of kinds) { const o = j.outputs?.find((x) => x.kind === k && x.files.length); if (o) return o.files; }
  return [];
}

export const isCheckTask = (id: string): boolean => id.startsWith('formbridge.');

/** The first file of the first output of `kinds`, or null. */
export function firstOutput(j: BridgeJob, kinds: ReadonlyArray<BridgeOutput['kind']>): BridgeFile | null {
  for (const k of kinds) { const o = j.outputs?.find((x) => x.kind === k && x.files.length); if (o) return o.files[0]; }
  return null;
}

/** The media slots of a workflow that take the picture and the mask. */
export function mediaSlots(w: BridgeWorkflow): { image: BridgeSlot | undefined; mask: BridgeSlot | undefined } {
  return { image: w.slots.find((s) => s.type === 'image' || s.type === 'media'), mask: w.slots.find((s) => s.type === 'mask') };
}

/** A Fill or Upscale generator for the crop-stitch path: the workflow run on the cropped area (and its mask), its first picture returned. */
export function bridgeGenerator(target: string, w: BridgeWorkflow, slots: SlotValues, opts: { reuse?: boolean; heard?: (j: BridgeJob, preview?: BridgePreview) => void; started?: (id: string) => void; stopped?: () => boolean } = {}): (image: Blob, mask?: Blob) => Promise<Blob> {
  return async (image, mask) => {
    const m = mediaSlots(w), media: Record<string, Blob> = {};
    if (m.image) media[m.image.name] = image;
    if (m.mask && mask) media[m.mask.name] = mask;
    const job = await bridgeRun(target, w.id, slots, media, opts.reuse ?? true);
    opts.started?.(job.id);
    const done = job.state === 'done' ? job : await followJob(target, job.id, opts.heard ?? (() => {}), opts.stopped ?? (() => false));
    opts.heard?.(done);
    const f = firstOutput(done, ['image']);
    if (!f) throw new Error(t('The task finished without a picture.'));
    return bridgeFile(target, f.file_id);
  };
}
