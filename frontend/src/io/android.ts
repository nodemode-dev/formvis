/** The Android app's side of the window (contract C5): the shell injects `window.__FORM_PLATFORM__` at document start
 *  (os android, form desktop, tablet or phone, and again when the window or its input devices change), and offers
 *  `FormvisAndroid` for saving a file the engine wrote to a place the person picks, or sharing it. Files opened with
 *  formvis from another app arrive through `window.__formvisOpen` or the `open` query of the first page. */

export interface FormPlatform { os: string; form: 'desktop' | 'tablet' | 'phone' }
interface Bridge { save(token: string, path: string, name: string, mime: string): void; share(token: string, path: string, name: string, mime: string): void }
type Host = Window & { __FORM_PLATFORM__?: Partial<FormPlatform>; FormvisAndroid?: Bridge; __formvisAndroidDone?: (token: string, label: string) => void; __formvisOpen?: (paths: string[]) => void };

const host = window as Host;
const waiting = new Map<string, (label: string) => void>();
let serial = 0;

export function platform(): FormPlatform {
  const p = host.__FORM_PLATFORM__, form = p?.form === 'tablet' || p?.form === 'phone' ? p.form : 'desktop';
  return { os: typeof p?.os === 'string' ? p.os : 'desktop', form };
}

export const onAndroid = (): boolean => platform().os === 'android';

/** The layout follows the form factor: `data-form` on the root picks the desktop layout, its touch-sized variant for a
 *  tablet, or the single column for a phone (styles/shell.css); `data-os` marks Android. Set before the window shows. */
export function applyPlatform(): void {
  const set = (): void => {
    const p = platform(), root = document.documentElement;
    if (root.dataset.os !== p.os) root.dataset.os = p.os;
    if (root.dataset.form !== p.form) root.dataset.form = p.form;
  };
  set();
  window.addEventListener('form-platform', set);
}

host.__formvisAndroidDone = (token, label) => { const done = waiting.get(token); waiting.delete(token); done?.(label); };

/** Asks the person where the engine's file at `path` goes (Android's own save panel); the name it was saved under, or
 *  an empty string when they cancelled or no shell is there. */
export function androidSave(path: string, name: string, mime: string): Promise<string> {
  const b = host.FormvisAndroid;
  if (!b) return Promise.resolve('');
  const token = `s${++serial}`;
  return new Promise((resolve) => { waiting.set(token, resolve); b.save(token, path, name, mime || 'application/octet-stream'); });
}

/** Files handed to formvis by another app: those in the first page's address, then each one as it comes. */
export function listenAndroid(open: (paths: string[]) => void): void {
  if (!onAndroid()) return;
  host.__formvisOpen = (paths) => { if (Array.isArray(paths) && paths.length) open(paths.filter((p) => typeof p === 'string')); };
  const first = new URLSearchParams(location.search).getAll('open');
  if (first.length) open(first);
}
