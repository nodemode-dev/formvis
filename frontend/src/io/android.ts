/** The Android app's side of the window (contract C5): the shell injects `window.__FORM_PLATFORM__` at document start
 *  (os android, form desktop, tablet or phone, and again when the window or its input devices change), and offers
 *  `FormvisAndroid` for saving a file the engine wrote to a place the person picks, or sharing it. Files opened with
 *  formvis from another app arrive through `window.__formvisOpen` or the `open` query of the first page. */

export interface FormPlatform { os: string; form: 'desktop' | 'tablet' | 'phone' }
interface Bridge {
  save(token: string, path: string, name: string, mime: string): void; share(token: string, path: string, name: string, mime: string): void;
  termux?(token: string): void; allowTermux?(token: string): void; startAgent?(token: string, id: string): void;
}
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

/** Termux as the shell's shared bridge reports it (contract C3, MainActivity.Bridge termux): installed, whether this app
 *  may run commands there, whether Termux answered, the agents found on its PATH, and the setup steps still to do. */
export interface TermuxAgent { id: string; program: string; label: string }
export interface TermuxState { installed: boolean; permitted: boolean; answered: boolean; agents: TermuxAgent[]; steps: string[]; note: string }
const NO_TERMUX: TermuxState = { installed: false, permitted: false, answered: false, agents: [], steps: [], note: '' };

function ask(call: ((token: string) => void) | undefined): Promise<string> {
  if (!call) return Promise.resolve('');
  const token = `t${++serial}`;
  return new Promise((resolve) => { waiting.set(token, resolve); call(token); });
}

function termuxState(text: string): TermuxState {
  try {
    const s = JSON.parse(text) as Partial<TermuxState>;
    return {
      installed: s.installed === true, permitted: s.permitted === true, answered: s.answered === true,
      agents: Array.isArray(s.agents) ? s.agents.filter((a): a is TermuxAgent => !!a && typeof a.id === 'string' && typeof a.label === 'string') : [],
      steps: Array.isArray(s.steps) ? s.steps.filter((x): x is string => typeof x === 'string') : [], note: typeof s.note === 'string' ? s.note : '',
    };
  } catch { return NO_TERMUX; }
}

export const termuxCheck = (): Promise<TermuxState> => { const b = host.FormvisAndroid; return ask(b?.termux?.bind(b)).then(termuxState); };
export const termuxAllow = (): Promise<TermuxState> => { const b = host.FormvisAndroid; return ask(b?.allowTermux?.bind(b)).then(termuxState); };
export const termuxRun = (id: string): Promise<boolean> => { const b = host.FormvisAndroid; return ask(b?.startAgent ? (token) => b.startAgent?.(token, id) : undefined).then((said) => said === 'started'); };

/** Files handed to formvis by another app: those in the first page's address, then each one as it comes. */
export function listenAndroid(open: (paths: string[]) => void): void {
  if (!onAndroid()) return;
  host.__formvisOpen = (paths) => { if (Array.isArray(paths) && paths.length) open(paths.filter((p) => typeof p === 'string')); };
  const first = new URLSearchParams(location.search).getAll('open');
  if (first.length) open(first);
}
