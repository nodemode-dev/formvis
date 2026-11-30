import { Raster, toBlob, type Engine, type ID, type Surface } from '../../engine';
import { compositeWithout, eightKPlusOne, landVideo, MAX_TASK_FRAMES, paintedKeyframes, strokesBetween, videoSource } from '../../engine/bridge-media';
import { bridgeFile, bridgeRun, firstOutput, followJob, outputFiles, tf, type BridgeFile, type BridgeJob, type BridgePreview, type BridgeSlot, type BridgeWorkflow, type SlotValues } from '../../io/bridge';
import { t } from '../i18n';
import { imagesFor } from './send-to';
import { stoppable } from './generate-image';

export type Section = 'still' | 'video';
export interface TaskLanded { landed: 'layer' | 'document'; width?: number; height?: number; layer?: ID | null; matte?: ID | null; note?: string }
export interface TaskRun { reuse: boolean; heard: (j: BridgeJob, p?: BridgePreview) => void; started: (id: string) => void; stopped: () => boolean; said: (text: string) => void }

const VIDEO_TYPES = new Set(['video', 'frames', 'movie']);
const videoSlot = (w: BridgeWorkflow): BridgeSlot | undefined => w.slots.find((s) => VIDEO_TYPES.has(s.type));
const keySlot = (w: BridgeWorkflow): BridgeSlot | undefined => w.slots.find((s) => s.type === 'keyframes');
const mediaSlot = (w: BridgeWorkflow): BridgeSlot | undefined => w.slots.find((s) => s.type === 'media');
export const strokesSlot = (w: BridgeWorkflow): BridgeSlot | undefined => (w.media === 'video' ? undefined : w.slots.find((s) => s.type === 'image' && s.name === 'strokes'));

export function section(w: BridgeWorkflow): Section { return w.media === 'video' ? 'video' : 'still'; }

const onVideo = (e: Engine): boolean => !!e.current?.activeLayer?.video;

export function usesVideoLayer(e: Engine, w: BridgeWorkflow): boolean {
  return !!videoSlot(w) || !!keySlot(w) || (!!mediaSlot(w) && onVideo(e));
}

export function fitReason(e: Engine, w: BridgeWorkflow): string {
  if (!e.current) return t('Open or create a picture first.');
  if (mediaSlot(w)) return '';
  if (w.media === 'video') {
    if (videoSlot(w) || keySlot(w)) return onVideo(e) ? '' : t('Choose a video layer first: this task works on its frames.');
    return onVideo(e) ? t('Choose a picture layer first: this task animates a still.') : '';
  }
  return onVideo(e) ? t('Choose a picture layer first: still tasks work on the picture.') : '';
}

async function frameBlobs(frames: Raster[]): Promise<Blob[]> {
  const out: Blob[] = [];
  for (const f of frames) out.push(await toBlob(f.canvas));
  return out;
}

function selectionMask(e: Engine): Surface | null {
  const p = e.current;
  if (!p?.selection) return null;
  return imagesFor(e, 'selection', 'comfyui', p.name)[1]?.surface ?? null;
}

async function follow(target: string, w: BridgeWorkflow, slots: SlotValues, media: Record<string, Blob | Blob[]>, run: TaskRun): Promise<BridgeJob> {
  let started: BridgeJob;
  try { started = await bridgeRun(target, w.id, slots, media, run.reuse); } finally { for (const k of Object.keys(media)) delete media[k]; }
  run.started(started.id);
  const job = started.state === 'done' ? started : await stoppable(() => followJob(target, started.id, run.heard, run.stopped));
  run.heard(job);
  return job;
}

async function rasters(target: string, ids: string[], w: number | null, h: number | null): Promise<Raster[]> {
  const out: Raster[] = [];
  for (const id of ids) {
    const bmp = await createImageBitmap(await bridgeFile(target, id));
    const r = new Raster(w ?? bmp.width, h ?? bmp.height);
    r.ctx.drawImage(bmp, 0, 0, r.width, r.height);
    bmp.close();
    r.touch();
    out.push(r);
  }
  return out;
}

export async function runVideoTask(e: Engine, target: string, w: BridgeWorkflow, slots: SlotValues, run: TaskRun): Promise<TaskLanded> {
  const p = e.current;
  if (!p) throw new Error(t('Open or create a picture first.'));
  const reason = fitReason(e, w);
  if (reason) throw new Error(reason);
  const media: Record<string, Blob | Blob[]> = {};
  const needsFrames = usesVideoLayer(e, w), src = needsFrames ? videoSource(e) : null;
  if (needsFrames && (!src || !src.frames.length)) throw new Error(t('The video layer has no frames in the work area.'));
  if (src && src.available > src.frames.length) run.said(tf('The work area has {count} frames; the task uses the first {used}.', { count: src.available, used: src.frames.length }));
  const ks = keySlot(w), vs = videoSlot(w) ?? (src ? mediaSlot(w) : undefined);
  if (src && vs) media[vs.name] = await frameBlobs(src.frames);
  if (src && ks) {
    const keys = paintedKeyframes(src);
    if (!keys.length) throw new Error(t('Paint at least one keyframe on frames 0, 8, 16 and so on of the work area.'));
    media[ks.name] = await frameBlobs(keys.map((i) => src.frames[i]));
    slots[ks.name] = keys;
  }
  for (const s of w.slots) {
    if (s.type === 'image' && !media[s.name]) {
      if (src && s.name === 'strokes') media[s.name] = await toBlob(strokesBetween(src.frames[0], src.original[0]).canvas);
      else if (src) media[s.name] = await toBlob(src.frames[0].canvas);
      else { const a = p.activeLayer; media[s.name] = await toBlob(a && !a.isGroup ? e.renderLayerAlone(a.id) : (e.flattened() ?? new Raster(p.doc.width, p.doc.height).canvas)); }
    } else if (s.type === 'media' && !media[s.name]) {
      media[s.name] = await toBlob(e.flattened() ?? new Raster(p.doc.width, p.doc.height).canvas);
    } else if (s.type === 'mask') {
      const m = selectionMask(e);
      if (m) media[s.name] = await toBlob(m);
      else if (s.required) throw new Error(t('Make a selection first: it marks the area the task works on.'));
    }
  }
  if (src && ks) {
    const frames = w.slots.find((s) => s.name === 'frames' && s.type === 'int'), fps = w.slots.find((s) => s.name === 'fps' && s.type === 'float');
    if (frames) slots[frames.name] = eightKPlusOne(Math.min(MAX_TASK_FRAMES, src.frames.length));
    if (fps) slots[fps.name] = src.fps;
  }
  const docId = p.id, start = src?.start ?? e.video?.workIn ?? 0, above = src?.layerId ?? p.activeLayer?.id ?? null;
  const job = await follow(target, w, slots, media, run);
  if (e.current?.id !== docId) throw new Error(t('The task finished, but its document is no longer the active one.'));
  const byFrame = (a: BridgeFile, b: BridgeFile): number => (a.frame ?? Infinity) - (b.frame ?? Infinity) || 0;
  let pics = [...outputFiles(job, ['frames', 'image'])].sort(byFrame), mats = [...outputFiles(job, ['matte', 'mask'])].sort(byFrame);
  if (!pics.length && !mats.length) throw new Error(t('The task finished without a picture.'));
  let note: string | undefined;
  if (pics.length && mats.length && pics.length !== mats.length) {
    const n = Math.min(pics.length, mats.length);
    note = tf('The task returned {pictures} pictures and {mattes} mattes; both were cut to the first {used}.', { pictures: pics.length, mattes: mats.length, used: n });
    pics = pics.slice(0, n); mats = mats.slice(0, n);
  }
  const W = p.doc.width, H = p.doc.height;
  const probe = pics.length ? await createImageBitmap(await bridgeFile(target, pics[0].file_id)) : null;
  const own = !!probe && (probe.width !== W || probe.height !== H);
  const size = probe ? { w: probe.width, h: probe.height } : { w: W, h: H };
  probe?.close();
  const frames = await rasters(target, pics.map((f) => f.file_id), own ? size.w : W, own ? size.h : H);
  const matte = mats.length ? await rasters(target, mats.map((f) => f.file_id), own ? size.w : W, own ? size.h : H) : null;
  const matteName = tf('{task} matte', { task: w.title });
  if (own) {
    if (!e.newDocument(size.w, size.h, `${p.name} ${w.title}`)) throw new Error(t('The result could not be placed.'));
    const ids = landVideo(e, null, 0, w.title, matteName, frames, matte);
    return { landed: 'document', width: size.w, height: size.h, layer: ids.result, matte: ids.matte, note };
  }
  const ids = landVideo(e, above, start, w.title, matteName, frames, matte);
  if (!ids.result && !ids.matte) throw new Error(t('The result could not be placed.'));
  return { landed: 'layer', layer: ids.result, matte: ids.matte, note };
}

export async function runStrokesTask(e: Engine, target: string, w: BridgeWorkflow, slots: SlotValues, strokes: ID | null, run: TaskRun): Promise<TaskLanded> {
  const p = e.current;
  if (!p) throw new Error(t('Open or create a picture first.'));
  const ss = strokesSlot(w);
  const layer = strokes ? p.layer(strokes) : null;
  if (!ss || !layer) throw new Error(t('Choose a strokes layer: paint the strokes on a layer above the picture.'));
  const media: Record<string, Blob> = {};
  const mask = selectionMask(e), sel = p.selection;
  for (const s of w.slots) {
    if (s.type === 'image' && s.name !== ss.name && !media[s.name]) media[s.name] = await toBlob(compositeWithout(p.doc, layer.id));
    else if (s.type === 'mask') {
      if (mask) media[s.name] = await toBlob(mask);
      else if (s.required) throw new Error(t('Make a selection first: it marks the area the task paints.'));
    }
  }
  media[ss.name] = await toBlob(e.renderLayerAlone(layer.id));
  const docId = p.id;
  const job = await follow(target, w, slots, media, run);
  if (e.current?.id !== docId) throw new Error(t('The task finished, but its document is no longer the active one.'));
  const f = firstOutput(job, ['image']);
  if (!f) throw new Error(t('The task finished without a picture.'));
  const W = p.doc.width, H = p.doc.height, [r] = await rasters(target, [f.file_id], W, H);
  let maskRaster: Raster | null = null;
  if (sel && w.slots.some((s) => s.type === 'mask')) { maskRaster = new Raster(W, H); maskRaster.ctx.drawImage(sel.surface() as CanvasImageSource, sel.x, sel.y); maskRaster.touch(); }
  const seed = typeof job.seed_used === 'number' ? ` (seed ${job.seed_used})` : '';
  e.insertRasterLayer(r, `${w.title}${seed}`, 0, 0, maskRaster ? { mask: { raster: maskRaster, enabled: true, linked: true, placement: null } } : {}, w.title);
  return { landed: 'layer', layer: p.activeLayer?.id ?? null };
}
