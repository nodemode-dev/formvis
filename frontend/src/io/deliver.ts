/** Hands a file formvis made to the person, for the panels and plug-ins that are built without the app's own hand-over:
 *  the app sets it to its save panel (desktop), the system's save sheet (Android) or a download (browser). The shell has no
 *  download handler and macOS drops a download then, so nothing here may go through a link of its own. `kind` names the
 *  ending of a format a plug-in added. False when nothing was written. */
export const delivery: { file: (blob: Blob, name: string, kind?: string) => Promise<boolean> } = { file: async () => false };
