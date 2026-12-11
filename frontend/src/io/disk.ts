/** Files on this computer through the desktop app's own open and save panels (1.87.0, CLOSE_GAPS P01). The panels come
 *  from the shell's dialog plugin; the engine reads and writes the chosen paths. In a browser there are no panels:
 *  callers keep the library prompt, the file picker and downloads. */

export const hasPanels = (): boolean => '__TAURI_INTERNALS__' in window;

export interface PanelFilter { name: string; extensions: string[] }

export const PROJECT_FILTER: PanelFilter = { name: 'formvis Project', extensions: ['fvd'] };

async function invoke<T>(cmd: string, args: Record<string, unknown>): Promise<T> {
  const core = await import('@tauri-apps/api/core');
  return core.invoke<T>(cmd, args);
}

/** What the page does when a system file dialog has not come back for a while: `slow` is told how to stop waiting
 *  (the call then answers as cancelled) and returns how to take its notice down when the dialog does come back. A
 *  desktop file portal that fails a request can leave the dialog call waiting for ever with no dialog on screen. */
export const dialogWatch: { afterMs: number; slow: ((stop: () => void) => () => void) | null } = { afterMs: 20000, slow: null };

export async function watched<T>(call: Promise<T>, cancelled: T): Promise<T> {
  let stop: () => void = () => undefined, takeDown: (() => void) | null = null;
  const gaveUp = new Promise<T>((done) => { stop = () => done(cancelled); });
  const timer = window.setTimeout(() => { takeDown = dialogWatch.slow?.(stop) ?? null; }, dialogWatch.afterMs);
  try {
    return await Promise.race([call, gaveUp]);
  } finally {
    window.clearTimeout(timer);
    (takeDown as (() => void) | null)?.();
  }
}

/** The shell's account of what the file dialogs need here (Linux: display, session bus, portal), for the slow-dialog notice. */
export const fileDialogReport = (): Promise<string> => invoke<string>('file_dialog_report', {});

/** The save panel: the chosen path, or null when it was cancelled. The panel itself asks before replacing a file. */
export async function chooseSavePath(title: string, defaultPath: string, filters: PanelFilter[]): Promise<string | null> {
  const path = await watched(invoke<string | null>('plugin:dialog|save', { options: { title, defaultPath, filters, canCreateDirectories: true } }), null);
  return typeof path === 'string' && path ? path : null;
}

/** The open panel: the chosen files, none when it was cancelled. */
export async function chooseOpenPaths(title: string, filters: PanelFilter[], defaultPath = ''): Promise<string[]> {
  const picked = await watched(invoke<string | string[] | null>('plugin:dialog|open', { options: { title, multiple: true, directory: false, filters, ...(defaultPath ? { defaultPath } : {}) } }), null);
  if (!picked) return [];
  return (Array.isArray(picked) ? picked : [picked]).filter((p): p is string => typeof p === 'string' && !!p);
}

/** The file name at the end of a path, on any system. */
export const baseName = (path: string): string => path.split(/[\\/]/).pop() ?? path;

/** The folder a path sits in. */
export const folderOf = (path: string): string => path.slice(0, Math.max(0, path.length - baseName(path).length - 1));

/** True for an absolute path on this computer rather than a library project's name. */
export const isDiskPath = (s: string): boolean => /^(\/|[A-Za-z]:[\\/]|\\\\)/.test(s);

/** What the desktop shell hands the page: files the system asked formvis to open (a double-clicked project, a second
 *  launch), and the request to quit or close the window, which the page answers with `confirmExit` once no document
 *  has unsaved changes. The listeners are registered first and the files that arrived earlier are taken after, so none is lost. */
export async function listenShell(on: { open: (paths: string[]) => Promise<void>; run: (runs: LaunchRun[]) => Promise<void>; exitRequested: () => void }): Promise<void> {
  const events = await import('@tauri-apps/api/event');
  let opening: Promise<void> = Promise.resolve();
  const runs = (list: unknown): void => { const ok = Array.isArray(list) ? list.filter(isLaunchRun) : []; if (ok.length) opening = opening.then(() => on.run(ok)).catch(() => undefined); };
  await events.listen<string[]>('formvis://open-paths', (e) => { if (Array.isArray(e.payload)) opening = opening.then(() => on.open(e.payload.filter((p) => typeof p === 'string'))).catch(() => undefined); });
  await events.listen<unknown>('formvis://launch-runs', (e) => runs(e.payload));
  await events.listen('formvis://exit-requested', () => on.exitRequested());
  const waiting = await invoke<string[]>('take_pending_opens', {});
  if (Array.isArray(waiting) && waiting.length) opening = opening.then(() => on.open(waiting)).catch(() => undefined);
  runs(await invoke<unknown>('take_pending_runs', {}).catch(() => []));
}

/** A launch argument the shell hands on: `--command <id>`, `--action <name>`, `--script <file>` (its text), or an error
 *  the shell met reading one. They run in order after the files of the same launch have opened. */
export type LaunchRun = { kind: 'command' | 'action' | 'script' | 'error'; value: string };
const isLaunchRun = (x: unknown): x is LaunchRun => !!x && typeof (x as LaunchRun).value === 'string' && ['command', 'action', 'script', 'error'].includes((x as LaunchRun).kind);

/** Linux: keeps the display server chosen in Preferences > Performance (auto, x11 or wayland) for the shell to apply at the next launch. */
export const setDisplayServer = (server: string): Promise<void> => invoke<void>('set_display_server', { server });

/** Linux AppImage: the applications menu entry the desktop app adds on its first start. `outcome` is what this start did. */
export interface DesktopEntryStatus { outcome: 'none' | 'added' | 'updated' | 'kept' | 'off' | 'failed'; appimage: boolean; enabled: boolean; path: string }
const NO_ENTRY: DesktopEntryStatus = { outcome: 'none', appimage: false, enabled: false, path: '' };
let seenEntry = NO_ENTRY;
const seen = (s: DesktopEntryStatus): DesktopEntryStatus => (seenEntry = s);
export const desktopEntrySeen = (): DesktopEntryStatus => seenEntry;
export const desktopEntryStatus = (): Promise<DesktopEntryStatus> => (hasPanels() ? invoke<DesktopEntryStatus>('desktop_entry_status', {}).then(seen, () => NO_ENTRY) : Promise.resolve(NO_ENTRY));
export const setDesktopEntry = (on: boolean): Promise<DesktopEntryStatus> => invoke<DesktopEntryStatus>('desktop_entry_set', { on }).then(seen);

/** The graphics API the native renderer uses from the next launch (auto, vulkan, gl, metal, dx12), kept by the shell. */
export const setGraphicsBackend = (backend: string): Promise<void> => invoke<void>('set_graphics_backend', { backend });

/** Lets the app exit: every unsaved document was saved or discarded. `cancel` instead says the person called the quit
 *  off, so an update waiting to restart the app does not. */
export const confirmExit = (cancel = false): Promise<void> => invoke<void>('confirm_exit', cancel ? { cancel: true } : {});

export interface UpdateReport { status: 'current' | 'available' | 'unconfigured' | 'failed'; version: string | null; message: string; notes?: string | null }

/** Help > Check for Updates: what the shell's update check found. */
export const checkForUpdate = (): Promise<UpdateReport> => invoke<UpdateReport>('check_for_update', {});

/** Downloads the update the last check found, then the app restarts. */
export const installUpdate = (): Promise<void> => invoke<void>('install_update', {});
