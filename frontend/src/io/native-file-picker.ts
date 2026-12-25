import { api } from './api';
import { chooseOpenPaths, hasPanels, type PanelFilter } from './disk';

/** Every file input in the desktop app opens the system's own open panel (2.12.1, after issue #55). The web view's
 *  file panel filters by media type, made from the input's `accept`; on Linux most of formvis's own kinds (.abr, .aco,
 *  .ase, .grd, .ggr, .pat, .csh, .asl, .shc, .act, .atn, .kys, .cube, .3dl, .look, .psb and more) have no registered
 *  type, so the panel hid them and the folder looked empty. The system panel filters by extension. The files chosen
 *  are read through the engine, put in the input and announced with `change`, as the web view would, so each picker's
 *  own code is unchanged. The browser build keeps the web view's panel. */

const WILD: Record<string, string[]> = {
  'image/*': ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'avif', 'svg', 'tif', 'tiff', 'heic', 'heif', 'ico', 'tga', 'qoi'],
  'video/*': ['mp4', 'mov', 'm4v', 'webm', 'mkv', 'avi'],
};
const TYPE: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', avif: 'image/avif', svg: 'image/svg+xml', tif: 'image/tiff', tiff: 'image/tiff',
  heic: 'image/heic', heif: 'image/heif', ico: 'image/x-icon', json: 'application/json', txt: 'text/plain', csv: 'text/csv', md: 'text/markdown', xml: 'text/xml', js: 'text/javascript', mjs: 'text/javascript',
  mp4: 'video/mp4', mov: 'video/quicktime', m4v: 'video/mp4', webm: 'video/webm', mkv: 'video/x-matroska', avi: 'video/x-msvideo', ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', woff2: 'font/woff2', wasm: 'application/wasm',
};

/** The input's `accept` as the system panel's filters: its extensions (each in lower and upper case), then All files. */
export function filtersOf(accept: string): PanelFilter[] {
  const exts = new Set<string>();
  for (const raw of accept.split(',')) {
    const a = raw.trim().toLowerCase();
    if (a.startsWith('.') && /^\.[a-z0-9]{1,12}$/.test(a)) exts.add(a.slice(1));
    else for (const x of WILD[a] ?? []) exts.add(x);
  }
  const all: PanelFilter = { name: 'All files', extensions: ['*'] };
  if (!exts.size) return [all];
  const list = [...exts], name = list.length <= 6 ? list.map((x) => `.${x}`).join(', ') : 'Supported files';
  return [{ name, extensions: [...list, ...list.map((x) => x.toUpperCase())] }, all];
}

const ext = (name: string): string => (name.match(/\.([^.\\/]+)$/)?.[1] ?? '').toLowerCase();
let open = false;

/** Opens the system panel for `input` and fills it with what was chosen; a cancel fires `cancel`, as the web view does. */
async function pick(input: HTMLInputElement, fallback: () => void): Promise<void> {
  if (open) return;
  open = true;
  let paths: string[];
  try { paths = await chooseOpenPaths('Open', filtersOf(input.accept)); } catch { open = false; fallback(); return; }
  try {
    if (!paths.length) { input.dispatchEvent(new Event('cancel')); return; }
    const files: File[] = [];
    for (const path of input.multiple ? paths : paths.slice(0, 1)) {
      const got = await api.readPath(path, [`.${ext(path)}`]);
      files.push(new File([got], got.name, { type: TYPE[ext(got.name)] ?? '' }));
    }
    const dt = new DataTransfer();
    for (const f of files) dt.items.add(f);
    input.files = dt.files;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  } catch (err) {
    window.dispatchEvent(new ErrorEvent('error', { message: `The file could not be read: ${err instanceof Error ? err.message : String(err)}` }));
  } finally { open = false; }
}

/** Installs the redirection once, in the desktop app only: `input.click()` and `showPicker()` (also on inputs never put
 *  in the page), and a click on a visible file input or its label. */
export function useNativeFilePicker(): void {
  if (!hasPanels()) return;
  const proto = HTMLInputElement.prototype, click = proto.click, show = proto.showPicker;
  const isFile = (el: HTMLInputElement): boolean => el.type === 'file' && !el.disabled && !el.webkitdirectory;
  proto.click = function (this: HTMLInputElement): void { if (isFile(this)) void pick(this, () => click.call(this)); else click.call(this); };
  if (show) proto.showPicker = function (this: HTMLInputElement): void { if (isFile(this)) void pick(this, () => show.call(this)); else show.call(this); };
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!(t instanceof HTMLInputElement) || !isFile(t) || !e.isTrusted) return;
    e.preventDefault();
    void pick(t, () => click.call(t));
  }, true);
}
