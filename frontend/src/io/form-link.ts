import { api, ApiError } from './api';

export type LinkKind = 'vector' | 'picture' | 'layout' | 'document' | 'audio' | 'video' | 'timeline';
export interface LinkApp { app: string; name: string; version: string; accepts: Array<{ kind: LinkKind; formats: string[] }>; does: string[]; running: boolean; installed: boolean; ready: boolean }
export interface LinkBack { app: string; document: string; object: string }
export interface LinkParcel { id: string; from: string; to: string; kind: LinkKind; title: string; files: Array<{ name: string; format: string; sha256: string; size: number }>; back: LinkBack | null; made: string; returned: boolean }
export interface LinkFile { name: string; format: string; blob: Blob }
export interface LinkOutgoing { kind: LinkKind; title: string; files: LinkFile[]; back: LinkBack | null }

/** Whether `app` said it takes every one of `formats` as `kind`. */
export const takes = (app: LinkApp, kind: LinkKind, ...formats: string[]): boolean => app.accepts.some((a) => a.kind === kind && formats.every((f) => a.formats.includes(f)));

/** A file name every system takes, from a title or a layer's name. */
export function fileName(title: string, format: string): string {
  const stem = title.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069/\\:*?"<>|]+/g, ' ').replace(/\.{2,}/g, '.').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '').slice(0, 50).replace(/[. ]+$/, '');
  return `${!stem || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(stem) ? 'Untitled' : stem}.${format}`;
}

function body(to: string | null, p: LinkOutgoing): FormData {
  const f = new FormData();
  f.append('parcel', JSON.stringify({ ...(to ? { to } : {}), kind: p.kind, title: p.title.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').slice(0, 200), back: p.back, files: p.files.map(({ name, format }) => ({ name, format })) }));
  for (const x of p.files) f.append('files', x.blob, x.name);
  return f;
}

let ready: boolean | null = null;

export const link = {
  /** Null where this engine has no Send To. Every engine answers /status; the other routes exist only with formlink. */
  async apps(): Promise<LinkApp[] | null> {
    try { ready ??= ((await (await api.linkCall('/status')).json()) as { ready: boolean }).ready; if (!ready) return null; return ((await (await api.linkCall('/apps')).json()) as { apps: LinkApp[] }).apps; } catch (err) { if (err instanceof ApiError && err.status === 404) return null; throw err; }
  },
  async inbox(): Promise<LinkParcel[]> { return ((await (await api.linkCall('/inbox')).json()) as { parcels: LinkParcel[] }).parcels; },
  async send(to: string, p: LinkOutgoing): Promise<string> { return ((await (await api.linkCall('/send', { method: 'POST', body: body(to, p) })).json()) as { id: string }).id; },
  async answer(p: LinkOutgoing): Promise<string> { return ((await (await api.linkCall('/back', { method: 'POST', body: body(null, p) })).json()) as { id: string }).id; },
  async openApp(app: string): Promise<void> { await api.linkCall(`/apps/${encodeURIComponent(app)}/open`, { method: 'POST' }); },
  async take(id: string): Promise<LinkParcel> { return (await (await api.linkCall(`/inbox/${id}/take`, { method: 'POST' })).json()) as LinkParcel; },
  async file(p: LinkParcel, index: number): Promise<File> {
    const f = p.files[index], type = { svg: 'image/svg+xml', png: 'image/png', tiff: 'image/tiff', psd: 'image/vnd.adobe.photoshop' }[f.format] ?? '', known = new RegExp(`\\.${f.format === 'tiff' ? 'tiff?' : f.format}$`, 'i').test(f.name);
    return new File([await (await api.linkCall(`/inbox/${p.id}/files/${index}`)).blob()], known ? f.name : `${f.name}.${f.format}`, { type });
  },
  async release(id: string): Promise<void> { await api.linkCall(`/inbox/${id}/release`, { method: 'POST' }); },
  async drop(id: string): Promise<void> { await api.linkCall(`/inbox/${id}`, { method: 'DELETE' }); },
};
