import type { Doc, ID } from './types';
import type { Raster } from './surface';
import type { TiledRaster } from './tiled';
import type { SelectionMask } from './selection';
import { shrinkPatch } from './patch-shrink';

/** paths: a copy of the document's paths, carried only by path edits' steps (their undo and redo restore it; other
 *  steps leave paths as they are, since drawing with the Pen is not itself a step). */
export interface Snapshot { doc: Doc; activeId: ID | null; selection: SelectionMask | null; paths?: unknown; video?: unknown; frames?: unknown }
/* frames (1.59.8): a copy of the frame animation (frames, current, loops), carried by steps that change it (Convert to
   Frame Animation), as video and paths are carried. */
/* video (1.59.5, DEV_PLAN 25): a copy of the video timeline, carried only by timeline edits' steps, as paths are. */
export interface PixelPatch { raster: Raster | TiledRaster; x: number; y: number; before: ImageData; after: ImageData; paged?: { key: string; w: number; h: number } | null; lazy?: boolean; disk?: { before: string; after: string; w: number; h: number } | null; redo?: () => ImageData }
/* redo (DEV_PLAN 36.18): `after` is not kept (a pixel's worth stands in); redo works it out again with this, from the
   layer's pixels as undo left them (a solid fill's recipe), so a step holds one side of its tile, as a lazy one does. */
/* lazy (1.60.9, DEV_PLAN 26.4): only `before` is kept; `after` is what the layer holds when the step is undone, read
   there just before `before` is written back (a whole-layer filter's undo, halved). */
/* paged (1.60.8, DEV_PLAN 26.3): kept in the engine's undo store under `key`, its before and after pixels (w by h)
   replaced here by a pixel's worth each until an undo or redo brings them back. */
/** What a step moved outside the document (the places frames and keyframes keep, the paths): `back` undoes it, `forth`
 *  makes it again. Collected as patches are, so a step made inside another one hands it on. */
export interface Carried { back(): void; forth(): void }
export interface HistoryEntry { name: string; before: Snapshot; after: Snapshot; patches: PixelPatch[]; beforeRev: number; afterRev: number; streamed?: boolean; carried?: readonly Carried[] }
/* streamed (1.62.7, DEV_PLAN 26.6e): a step whose patches keep both sides on the engine's disk (`disk`), applied a tile at
   a time by undo and redo rather than brought into memory together: a filter on a giant layer, up to 2.4 GB a side. */

export class History {
  /** Called as any step ends (1.55.9): the engine brings floats into step with the step's 8-bit pixels and returns the
   *  snapshot to keep, or null when nothing changed. One engine per window, so one hook. */
  static onStepEnd: ((h: History, before: Snapshot, patches: readonly PixelPatch[]) => Snapshot | null) | null = null;
  /** Most steps kept. */
  entryLimit = 100;
  /** Most bytes the steps may hold beyond what the live document uses. */
  byteLimit = 256 * 1024 * 1024;
  /** Names the document's state; equal revisions mean the same state. */
  revision = 0;
  private past: HistoryEntry[] = [];
  private future: HistoryEntry[] = [];
  private pending: { name: string; before: Snapshot; patches: PixelPatch[]; carried: Carried[]; opened: Doc } | null = null;
  private grown: { from: Doc; to: Doc } | null = null;
  private depth = 0;
  private counter = 0;
  private saved = 0;

  get canUndo(): boolean { return this.depth === 0 && this.past.length > 0; }
  get canRedo(): boolean { return this.depth === 0 && this.future.length > 0; }
  get last(): HistoryEntry | null { return this.depth === 0 ? this.past[this.past.length - 1] ?? null : null; }
  get undoName(): string { return this.canUndo ? this.past[this.past.length - 1].name : ''; }
  get redoName(): string { return this.canRedo ? this.future[this.future.length - 1].name : ''; }
  /** Every step kept, oldest first, undone ones after the done ones; `current` is how many are done. */
  get steps(): { names: string[]; current: number } {
    return { names: [...this.past.map((e) => e.name), ...[...this.future].reverse().map((e) => e.name)], current: this.past.length };
  }
  /** Names the latest done step (the assistant gives a command's step the command's label). */
  renameLast(name: string): void { const e = this.past[this.past.length - 1]; if (e && this.depth === 0 && e.name !== name) e.name = name; }
  get modified(): boolean { return this.revision !== this.saved; }
  get open(): boolean { return this.depth > 0; }
  markSaved(): void { this.saved = this.revision; }
  markUnsaved(): void { this.saved = -1; }

  /** A tool readied its layer (its pixels grown to the canvas, a mask made) before opening its step: `to` is the document
   *  since, `from` the one before. The next step starts at `from`, so Undo gives the layer its own box back. */
  noteGrown(from: Doc, to: Doc): void {
    if (this.depth === 0 && from !== to) this.grown = { from: this.ungrown(from), to };
  }

  /** `doc`, or the document from before a tool readied its layer when nothing else has changed since. */
  ungrown(doc: Doc): Doc { return this.grown?.to === doc ? this.grown.from : doc; }

  /** Opens a step. Only the outermost call starts one; nested calls just count deeper. */
  begin(name: string, snap: Snapshot): void {
    if (this.depth++ > 0) return;
    const from = this.ungrown(snap.doc);
    this.pending = { name, before: from === snap.doc ? snap : { ...snap, doc: from }, patches: [], carried: [], opened: snap.doc };
    this.grown = null;
  }

  /** The document the step being built started from. */
  get pendingDoc(): Doc | null { return this.pending?.before.doc ?? null; }

  /** The document Undo of the step being built brings back, for the one it was opened on; any other document as it is. */
  startOf(doc: Doc): Doc { return this.pending?.opened === doc ? this.pending.before.doc : doc; }

  /** True while the step being built has done nothing but take over a layer readied before it. */
  onlyGrown(doc: Doc): boolean { const p = this.pending; return !!p && p.opened === doc && p.before.doc !== doc && !p.patches.length && !p.carried.length; }

  addPatch(patch: PixelPatch): void { if (this.pending) this.pending.patches.push(patch); }
  addCarried(c: Carried): void { if (this.pending) this.pending.carried.push(c); }

  /** The in-place pixel patches of the step being built (1.55.9), so a 16-bit or CMYK layer's floats can follow them. */
  get pendingPatches(): readonly PixelPatch[] { return this.pending?.patches ?? []; }

  end(snap: Snapshot): boolean {
    if (this.depth === 0) return false;
    this.depth--;
    if (this.depth > 0 || !this.pending) return false;
    const p = this.pending, idle = this.onlyGrown(snap.doc);
    this.pending = null;
    const hooked = History.onStepEnd && !idle ? History.onStepEnd(this, p.before, p.patches) : null;
    if (hooked) snap = { ...hooked, ...(snap.video !== undefined ? { video: snap.video } : {}), ...(snap.frames !== undefined ? { frames: snap.frames } : {}) };   // the timelines kept (1.59.5, 1.59.8)
    if (p.patches.length) { const kept = p.patches.flatMap(shrinkPatch); p.patches.length = 0; p.patches.push(...kept); }
    const framesSame = p.before.frames === undefined || JSON.stringify(p.before.frames) === JSON.stringify(snap.frames);
    // A step that changed nothing is dropped; a path edit's step (it carries the paths) counts when the paths changed,
    // and a timeline edit's (it carries the video timeline, 1.59.5) when the timeline changed.
    const pathsSame = !p.before.paths || JSON.stringify(p.before.paths) === JSON.stringify(snap.paths);
    const videoSame = p.before.video === undefined || JSON.stringify(p.before.video) === JSON.stringify(snap.video);
    if (!p.patches.length && !p.carried.length && p.opened === snap.doc && p.before.selection === snap.selection && pathsSame && videoSame && framesSame) {
      this.noteGrown(p.before.doc, snap.doc);
      return false;
    }
    const beforeRev = this.revision, afterRev = ++this.counter;
    this.revision = afterRev;
    this.past.push({ name: p.name, before: p.before, after: snap, patches: p.patches, beforeRev, afterRev, ...(p.carried.length ? { carried: p.carried } : {}) });
    const gone = this.future;
    this.future = [];
    for (const e of gone) History.onDrop?.(e);
    this.trim(snap);
    return true;
  }

  /** Throws the open step away, however deeply nested; gives back the snapshot it began with. */
  abort(): Snapshot | null {
    const before = this.pending ? this.pending.before : null;
    this.pending = null;
    this.depth = 0;
    return before;
  }

  rollback(): { before: Snapshot; patches: PixelPatch[]; carried: Carried[] } | null {
    const p = this.pending;
    this.pending = null;
    this.depth = 0;
    return p ? { before: p.before, patches: p.patches, carried: p.carried } : null;
  }

  /** The last step's result replaced by `snap` while nothing is undone or open (1.66.0: a fill layer made, then set
   *  in its dialog, stays one step); false when there is no such step. */
  amend(snap: Snapshot): boolean {
    const e = this.past[this.past.length - 1];
    if (!e || this.depth > 0 || this.future.length) return false;
    e.after = snap;
    return true;
  }

  /** The last step folded into the one before it, so both undo as one (arrow-key nudges in a burst); only when both
   *  carry no pixel patches and nothing is undone or open. False otherwise. */
  foldLast(): boolean {
    const n = this.past.length;
    if (n < 2 || this.depth > 0 || this.future.length) return false;
    const a = this.past[n - 2], b = this.past[n - 1];
    if (a.patches.length || b.patches.length || a.carried || b.carried || a.name !== b.name) return false;
    this.past.splice(n - 1, 1);
    a.after = b.after;
    a.afterRev = b.afterRev;
    return true;
  }

  /** The last step folded into the one before it when that one is named `first`, keeping the first's name (an Alt-drag's
   *  copy and its move undo as one); only when both carry no pixel patches and nothing is undone or open. */
  foldInto(first: string): boolean {
    const n = this.past.length;
    if (n < 2 || this.depth > 0 || this.future.length) return false;
    const a = this.past[n - 2], b = this.past[n - 1];
    if (a.name !== first || a.patches.length || b.patches.length || a.carried || b.carried) return false;
    this.past.splice(n - 1, 1);
    a.after = b.after;
    a.afterRev = b.afterRev;
    return true;
  }

  /** Forgets the steps undone (1.66.0: a fill layer's dialog cancelled leaves no step to redo). */
  dropRedo(): void { this.future = []; }

  /** Forgets the steps undone, each handed to `onDrop` so what it keeps in the engine's undo store goes too; how many went. */
  discardRedo(): number {
    if (this.depth > 0) return 0;
    const gone = this.future;
    this.future = [];
    for (const e of gone) History.onDrop?.(e);
    return gone.length;
  }

  /** The oldest kept state and every pixel patch done since, oldest first, for rebuilding pixels as they were
   *  (Edit > Fill with History). Undone steps are excluded, since undoing already wrote their pixels back. */
  origin(from = 0): { first: Snapshot | null; patches: PixelPatch[] } {
    // `from` is a history row index: 0 the starting point, k the state after k steps (the History panel's source column).
    const k = Math.min(Math.max(0, Math.floor(from)), this.past.length);
    return { first: k === 0 ? this.past[0]?.before ?? null : this.past[k - 1].after, patches: this.past.slice(k).flatMap((e) => e.patches) };
  }

  /** Takes back the last step, if allowed, and returns it. */
  undo(): HistoryEntry | null {
    if (!this.canUndo) return null;
    const e = this.past.pop()!;
    this.future.push(e);
    this.revision = e.beforeRev;
    return e;
  }

  /** Makes the next undone step again, if allowed, and returns it. */
  redo(): HistoryEntry | null {
    if (!this.canRedo) return null;
    const e = this.future.pop()!;
    this.past.push(e);
    this.revision = e.afterRev;
    return e;
  }

  /** Every raster the steps keep (1.60.4, DEV_PLAN 26.2): in their snapshots' layers (pixels, masks, smart objects'
   *  sources and filter masks) and their patches, so a closed document can release what nothing else keeps. */
  rasters(): Set<Raster> {
    const out = new Set<Raster>();
    const add = (s: Snapshot): void => { for (const l of s.doc.layers) for (const r of [l.raster, l.mask?.raster, l.smart?.source, l.smart?.filterMask]) if (r) out.add(r); };
    for (const e of [...this.past, ...this.future]) { add(e.before); add(e.after); for (const p of e.patches) if ('canvas' in p.raster) out.add(p.raster); }   // a tiled layer has no canvas to free (1.62.5)
    return out;
  }

  /** Bytes the kept steps hold on top of what the current state already uses. */
  retained(current: Snapshot): number {
    const live = new Set<ID>(), seen = new Set<ID>();
    for (const l of current.doc.layers) {
      if (l.raster) live.add(l.raster.id);
      if (l.mask?.raster) live.add(l.mask.raster.id);
    }
    const selections = new Set<SelectionMask>(), liveAlphas = new Set((current.doc.alphas ?? []).map((a) => a.mask));
    let bytes = 0;
    const count = (s: Snapshot): void => {
      for (const l of s.doc.layers) {
        for (const r of [l.raster, l.mask?.raster]) {
          if (r && !live.has(r.id) && !seen.has(r.id)) { seen.add(r.id); bytes += r.canvas.width * r.canvas.height * 4; }   // by its canvas: a paged raster counts nothing (1.61.3)
        }
      }
      if (s.selection && s.selection !== current.selection && !liveAlphas.has(s.selection) && !selections.has(s.selection)) { selections.add(s.selection); bytes += s.selection.bytes; }
      for (const a of s.doc.alphas ?? []) if (a.mask && !liveAlphas.has(a.mask) && !selections.has(a.mask)) { selections.add(a.mask); bytes += a.mask.bytes; }
    };
    for (const e of [...this.past, ...this.future]) {
      count(e.before);
      count(e.after);
      for (const q of e.patches) bytes += q.before.data.length + q.after.data.length;
    }
    return bytes;
  }

  /** Drops the oldest steps while there are too many or they hold too much. */
  private trim(current: Snapshot): void {
    while (this.past.length + this.future.length > 0 && (this.past.length + this.future.length > this.entryLimit || this.retained(current) > this.byteLimit)) {
      const gone = this.past.length ? this.past.shift() : this.future.shift();
      if (gone) History.onDrop?.(gone);   // its tiles in the engine's undo store dropped too (1.60.8)
    }
  }

  /** Handed each step trimmed away (1.60.8), so what it keeps outside the window can go. */
  static onDrop: ((e: HistoryEntry) => void) | null = null;
  /** The step an undo would take back, and the one a redo would make again (1.60.8: paged ones are brought back first). */
  peekUndo(): HistoryEntry | null { return this.canUndo ? this.past[this.past.length - 1] : null; }
  peekRedo(): HistoryEntry | null { return this.canRedo ? this.future[this.future.length - 1] : null; }
  /** Edit > Purge > Histories (1.68.0): forgets every step, done and undone, each handed to `onDrop` so what it keeps in
   *  the engine's undo store goes too; the current state stays. Not while a step is open. Gives back how many went. */
  clear(): number {
    if (this.depth > 0) return 0;
    const gone = [...this.past, ...this.future];
    this.past = [];
    this.future = [];
    for (const e of gone) History.onDrop?.(e);
    return gone.length;
  }
  /** Every step, for dropping all a closed document keeps outside the window. */
  entries(): HistoryEntry[] { return [...this.past, ...this.future]; }
  /** Steps read back from a project file, oldest first: `snaps` holds one state more than `names`, the last being the
   *  document's own. They carry no pixel patches, so undo and redo swap whole states. */
  load(names: readonly string[], snaps: readonly Snapshot[]): void {
    if (this.depth > 0 || !names.length || snaps.length !== names.length + 1) return;
    this.past = names.map((name, i) => ({ name, before: snaps[i], after: snaps[i + 1], patches: [], beforeRev: i, afterRev: i + 1 }));
    this.future = [];
    this.counter = names.length;
    this.revision = names.length;
    this.saved = names.length;
  }
  /** The patches that may go to the engine's undo store, oldest first: those of past steps but the last `keep`, not yet
   *  paged (1.60.8, DEV_PLAN 26.3). */
  pageable(keep: number): PixelPatch[] {
    const out: PixelPatch[] = [];
    for (const e of this.past.slice(0, Math.max(0, this.past.length - keep))) for (const q of e.patches) if (!q.paged && !q.disk) out.push(q);   // a streamed step's are on disk already (1.62.7)
    return out;
  }
}
