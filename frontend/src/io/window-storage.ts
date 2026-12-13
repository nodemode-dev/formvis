import { hasPanels } from './disk';

/** Desktop app: the window's localStorage is kept by the engine too (backend/app/core/window_origin.py), so a launch on
 *  another port, which is another origin with its own empty storage, gets every setting back before first paint. Each
 *  change is sent shortly after it is made; the stamp is written here only once the engine has the copy, so a copy that
 *  did not arrive never replaces newer settings at the next launch. */
const STAMP = 'formvis.storageStamp';
const WAIT_MS = 300;

let timer = 0;
let sending: Promise<void> = Promise.resolve();
let changed = false;

function snapshot(store: Storage): Record<string, string> {
  const items: Record<string, string> = {};
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    if (k === null || k === STAMP) continue;
    const v = store.getItem(k);
    if (v !== null) items[k] = v;
  }
  return items;
}

function send(store: Storage, keepalive: boolean): Promise<void> {
  window.clearTimeout(timer);
  timer = 0;
  changed = false;
  const stamp = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const body = JSON.stringify({ stamp, items: snapshot(store) });
  sending = sending.then(() => fetch('/api/window/storage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: keepalive && body.length < 60000 })
    .then((res) => { if (res.ok) store.setItem(STAMP, stamp); else changed = true; }, () => { changed = true; }));
  return sending;
}

/** Sends what is waiting now (the app calls it before it exits). */
export function flushWindowStorage(): Promise<void> {
  if (!hasPanels()) return Promise.resolve();
  try { return changed || timer ? send(localStorage, false) : sending; } catch { return Promise.resolve(); }
}

/** Follows every write to the window's localStorage from here on, and sends the current storage once. */
export function keepWindowStorage(): void {
  if (!hasPanels()) return;
  let store: Storage;
  try { store = localStorage; } catch { return; }
  const later = (): void => { changed = true; window.clearTimeout(timer); timer = window.setTimeout(() => { void send(store, false); }, WAIT_MS); };
  const proto = Storage.prototype, setItem = proto.setItem, removeItem = proto.removeItem, clear = proto.clear;
  proto.setItem = function (this: Storage, key: string, value: string): void { setItem.call(this, key, value); if (this === store && key !== STAMP) later(); };
  proto.removeItem = function (this: Storage, key: string): void { removeItem.call(this, key); if (this === store && key !== STAMP) later(); };
  proto.clear = function (this: Storage): void { clear.call(this); if (this === store) later(); };
  window.addEventListener('pagehide', () => { if (changed) void send(store, true); });
  void send(store, false);
}
