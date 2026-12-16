import type { LayerTextData, TextStyle } from 'ag-psd';
import type { Pt } from '../engine/types';

type Mat6 = readonly number[];
type Seg = [Pt, Pt, Pt, Pt];

export interface RawTextPath { bezierCurve?: { controlPoints?: unknown }; data?: { type?: unknown; frameMatrix?: unknown; textRange?: unknown } }

export type FrameRead =
  | { kind: 'box' | 'shape'; w: number; h: number; x: number; y: number; rotation: number; outline: Pt[][] }
  | { kind: 'path'; x: number; y: number; frame: { w: number; h: number }; points: Pt[]; offset: number };

export type FrameWrite = { kind: 'point' } | { kind: 'box'; w: number; h: number } | { kind: 'shape'; loops: Pt[][] };

const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const at = (m: Mat6, p: Pt): Pt => ({ x: m[0] * p.x + m[2] * p.y + m[4], y: m[1] * p.x + m[3] * p.y + m[5] });
const near = (a: Pt, b: Pt, e = 0.01): boolean => Math.abs(a.x - b.x) <= e && Math.abs(a.y - b.y) <= e;
const cubic = (s: Seg, t: number): Pt => {
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return { x: a * s[0].x + b * s[1].x + c * s[2].x + d * s[3].x, y: a * s[0].y + b * s[1].y + c * s[2].y + d * s[3].y };
};
const hull = (s: Seg): number => Math.hypot(s[1].x - s[0].x, s[1].y - s[0].y) + Math.hypot(s[2].x - s[1].x, s[2].y - s[1].y) + Math.hypot(s[3].x - s[2].x, s[3].y - s[2].y);
const straight = (s: Seg): boolean => near(s[1], s[0]) && near(s[2], s[3]);

function segmentsOf(tp: RawTextPath): Seg[] | null {
  const cp = tp.bezierCurve?.controlPoints, fm = tp.data?.frameMatrix;
  if (!Array.isArray(cp) || cp.length < 8 || cp.length % 8 || cp.length > 8 * 4000 || !cp.every(fin)) return null;
  const m: Mat6 = Array.isArray(fm) && fm.length === 6 && fm.every(fin) ? fm : [1, 0, 0, 1, 0, 0];
  const out: Seg[] = [];
  for (let i = 0; i < cp.length; i += 8) out.push([0, 2, 4, 6].map((k) => at(m, { x: cp[i + k] as number, y: cp[i + k + 1] as number })) as Seg);
  return out;
}

function flatten(segs: Seg[], step: number): Pt[] {
  const pts: Pt[] = [segs[0][0]];
  for (const s of segs) {
    const n = straight(s) ? 1 : Math.max(2, Math.min(256, Math.ceil(hull(s) / step)));
    for (let i = 1; i <= n; i++) pts.push(cubic(s, i / n));
  }
  return pts;
}

/** A PSD text layer's frame path (the second text engine block's TextFrameSet entry) in formvis's terms: area type in
 *  a rectangle as a box, in any other closed outline as text in a shape, type 2 as type on a path. `m` is the layer's
 *  text transform; `size` the type size in document pixels. Null when the layer has no frame, it is point type, or the
 *  transform skews or mirrors the frame (that type opens as before). */
export function readTextFrame(raw: unknown, m: Mat6, size: number): FrameRead | null {
  if (!raw || typeof raw !== 'object' || m.length !== 6 || !m.every(fin)) return null;
  const tp = raw as RawTextPath, type = tp.data?.type, segs = segmentsOf(tp);
  if (!segs || (type !== 1 && type !== 2)) return null;
  if (type === 2) {
    const docSegs = segs.map((s) => s.map((p) => at(m, p)) as Seg), lens = docSegs.map((s) => flatten([s], 2).reduce((a, p, i, all) => (i ? a + Math.hypot(p.x - all[i - 1].x, p.y - all[i - 1].y) : 0), 0));
    const total = lens.reduce((a, b) => a + b, 0);
    if (!(total > 0)) return null;
    const pts = flatten(docSegs, Math.max(1, total / 2000)), r = tp.data?.textRange, start = Array.isArray(r) && fin(r[0]) ? Math.max(0, Math.min(segs.length, r[0])) : 0;
    const whole = Math.floor(start), along = lens.slice(0, whole).reduce((a, b) => a + b, 0) + (whole < lens.length ? lens[whole] * (start - whole) : 0);
    const pad = Math.ceil(size * 1.5), xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), x = Math.floor(Math.min(...xs) - pad), y = Math.floor(Math.min(...ys) - pad);
    return { kind: 'path', x, y, frame: { w: Math.ceil(Math.max(...xs) - x + pad), h: Math.ceil(Math.max(...ys) - y + pad) }, points: pts.map((p) => ({ x: p.x - x, y: p.y - y })), offset: Math.round((along / total) * 10000) / 100 };
  }
  const sx = Math.hypot(m[0], m[1]), sy = Math.hypot(m[2], m[3]), det = m[0] * m[3] - m[1] * m[2];
  if (!(sx > 0) || !(sy > 0) || det <= 0 || Math.abs(m[0] * m[2] + m[1] * m[3]) / (sx * sy) > 1e-3) return null;
  const loops: Seg[][] = [];
  for (const s of segs) {
    const cur = loops[loops.length - 1];
    if (cur && near(cur[cur.length - 1][3], s[0])) cur.push(s); else loops.push([s]);
  }
  const scaled = loops.map((l) => l.map((s) => s.map((p) => ({ x: p.x * sx, y: p.y * sy })) as Seg));
  const flat = scaled.map((l) => flatten(l, 2)).filter((l) => l.length >= 4).map((l) => (near(l[0], l[l.length - 1], 0.5) ? l.slice(0, -1) : l));
  if (!flat.length) return null;
  const all = flat.flat(), x0 = Math.min(...all.map((p) => p.x)), y0 = Math.min(...all.map((p) => p.y)), x1 = Math.max(...all.map((p) => p.x)), y1 = Math.max(...all.map((p) => p.y));
  const w = Math.max(1, Math.ceil(x1 - x0 - 1e-3)), h = Math.max(1, Math.ceil(y1 - y0 - 1e-3));
  const rect = loops.length === 1 && loops[0].length === 4 && loops[0].every((s) => straight(s) && (Math.abs(s[0].x - s[3].x) < 0.01 || Math.abs(s[0].y - s[3].y) < 0.01));
  const centre = at(m, { x: (x0 + x1) / 2 / sx, y: (y0 + y1) / 2 / sy }), rotation = Math.round((Math.atan2(m[1], m[0]) * 180) / Math.PI * 1000) / 1000;
  return { kind: rect ? 'box' : 'shape', w, h, x: centre.x - (x1 - x0) / 2, y: centre.y - (y1 - y0) / 2, rotation, outline: rect ? [] : flat.map((l) => l.map((p) => ({ x: Math.round((p.x - x0) * 100) / 100, y: Math.round((p.y - y0) * 100) / 100 }))) };
}

class Real { constructor(readonly v: number) {} }
class Name { constructor(readonly v: string) {} }
class Dict { constructor(readonly e: Array<[number, Val]>) {} }
type Val = number | string | boolean | null | Real | Name | Dict | Val[];
const r = (v: number): Real => new Real(v), d = (...e: Array<[number, Val]>): Dict => new Dict(e);

function realText(v: number): string {
  if (!Number.isFinite(v)) return '0.0';
  if (Number.isInteger(v)) return `${v}.0`;
  const s = v.toFixed(5).replace(/0+$/, '');
  return s === '-0.' ? '0.0' : s.endsWith('.') ? `${s}0` : s;
}

function put(v: Val, out: number[]): void {
  const ascii = (s: string): void => { for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i) & 0xff); };
  if (v === null) ascii('/nil');
  else if (typeof v === 'boolean') ascii(v ? 'true' : 'false');
  else if (typeof v === 'number') ascii(String(Math.round(v)));
  else if (v instanceof Real) ascii(realText(v.v));
  else if (v instanceof Name) ascii(`/${v.v}`);
  else if (typeof v === 'string') {
    out.push(0x28, 0xfe, 0xff);
    for (let i = 0; i < v.length; i++) {
      const c = v.charCodeAt(i);
      for (const b of [c >> 8, c & 0xff]) { if (b === 0x28 || b === 0x29 || b === 0x5c) out.push(0x5c); out.push(b); }
    }
    out.push(0x29);
  } else if (Array.isArray(v)) { ascii('[ '); for (const x of v) { put(x, out); ascii(' '); } ascii(']'); }
  else { ascii('<< '); for (const [k, x] of v.e) { ascii(`/${k} `); put(x, out); ascii(' '); } ascii('>>'); }
}

const KINSOKU: Array<[string, string, string, string, string, number]> = [
  ['None', '', '', '', '', 0],
  ['PhotoshopKinsokuHard', '、。，．・：；？！ー―’”）〕］｝〉》」』】ヽヾゝゞ々ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ゛゜?!)]},.:;℃℉¢％‰', '‘“（〔［｛〈《「『【([{￥＄£＠§〒＃', '―‥', '、。.,', 1],
  ['PhotoshopKinsokuSoft', '、。，．・：；？！’”）〕］｝〉》」』】ヽヾゝゞ々', '‘“（〔［｛〈《「『【', '―‥', '、。.,', 2],
];
const MOJIKUMI: Array<[string, number]> = [['Photoshop6MojiKumiSet4', 2], ['Photoshop6MojiKumiSet3', 4], ['Photoshop6MojiKumiSet2', 3], ['Photoshop6MojiKumiSet1', 1]];
const JUSTIFY = ['left', 'right', 'center', 'justify-left', 'justify-right', 'justify-center', 'justify-all'];
const HIDDEN: Array<[string, string]> = [[' ', '1'], ['\r', '6'], ['\t', '0'], [' ', '5'], ['\u0003', '5'], ['　', '1'], ['­', '3']];

const paint = (c: { r?: number; g?: number; b?: number } | undefined): Dict => d([0, d([0, 1], [1, [r(1), r((c?.r ?? 0) / 255), r((c?.g ?? 0) / 255), r((c?.b ?? 0) / 255)]])], [99, new Name('SimplePaint')]);

function styleDict(s: TextStyle, font: number): Dict {
  const e: Array<[number, Val]> = [[0, font], [1, r(s.fontSize ?? 12)], [2, !!s.fauxBold], [3, !!s.fauxItalic], [4, s.autoLeading !== false], [5, r(s.leading ?? 0)],
    [6, r(s.horizontalScale ?? 1)], [7, r(s.verticalScale ?? 1)], [8, Math.round(s.tracking ?? 0)], [9, r(s.baselineShift ?? 0)], [11, s.autoKerning === false ? 0 : 1],
    [12, s.fontCaps ?? 0], [15, s.strikethrough ? 1 : 0], [16, s.underline ? 1 : 0], [53, paint(s.fillColor as { r?: number; g?: number; b?: number } | undefined)]];
  return d(...e);
}

function paraDict(p: LayerTextData['paragraphStyle'], full: boolean): Dict {
  const q = p ?? {}, j = Math.max(0, JUSTIFY.indexOf(q.justification ?? 'left'));
  const e: Array<[number, Val]> = [[0, j], [1, r(q.firstLineIndent ?? 0)], [2, r(q.startIndent ?? 0)], [3, r(q.endIndent ?? 0)], [4, r(q.spaceBefore ?? 0)], [5, r(q.spaceAfter ?? 0)]];
  if (full) e.push([6, 1], [7, r(1.2)], [8, 0], [9, true], [10, 6], [11, 2], [12, 2], [13, 0], [14, 36], [15, true], [16, r(0.5)], [17, [r(0.8), r(1), r(1.33)]], [18, [r(0), r(0), r(0)]], [19, [r(1), r(1), r(1)]]);
  return d(...e);
}

function frameDict(f: FrameWrite): Dict {
  if (f.kind === 'point') return d([0, d([2, d([6, [r(-1), r(-1)]], [11, d([4, -1], [7, false])])])]);
  const loops = f.kind === 'box' ? [[{ x: 0, y: 0 }, { x: f.w, y: 0 }, { x: f.w, y: f.h }, { x: 0, y: f.h }]] : f.loops;
  const pts: Val[] = [];
  for (const loop of loops) loop.forEach((p, i) => { const q = loop[(i + 1) % loop.length]; pts.push(r(p.x), r(p.y), r(p.x), r(p.y), r(q.x), r(q.y), r(q.x), r(q.y)); });
  return d([0, d([1, d([0, pts])], [2, d([0, 1], [6, [r(-2), r(-2)]], [11, d([4, -2], [7, false])])])]);
}

/** The PSD's second text engine block (`Txt2`) for the document's type layers, in their TextIndex order: each layer's
 *  story (its text, style runs and paragraph runs) and a view of it in its frame, the frames themselves in the
 *  TextFrameSet. A box frame is a closed rectangle and a shape's frame its outline, both in the layer's text space.
 *  The composed lines are left out, so the other editor lays the type out itself. */
export function textEngineData(items: ReadonlyArray<{ text: LayerTextData; frame: FrameWrite }>): Uint8Array {
  const fonts = ['AdobeInvisFont'], fontOf = (s: TextStyle | undefined): number => { const n = s?.font?.name || 'MyriadPro-Regular'; const i = fonts.indexOf(n); return i >= 0 ? i : fonts.push(n) - 1; };
  const objects: Val[] = items.map((it, i) => {
    const t = it.text, content = `${(t.text ?? '').replace(/\r?\n/g, '\r')}\r`, base = t.style ?? {};
    const runs = (t.styleRuns?.length ? t.styleRuns : [{ length: content.length - 1, style: base }]).map((x) => ({ length: Math.max(0, x.length), style: { ...base, ...x.style } }));
    const used = runs.reduce((a, x) => a + x.length, 0);
    runs[runs.length - 1].length += content.length - used;
    const styleRuns = runs.filter((x) => x.length > 0).map((x) => d([0, d([0, d([0, ''], [5, 0], [6, styleDict(x.style, fontOf(x.style))])])], [1, x.length]));
    const paraRuns = [d([0, d([0, d([0, ''], [5, paraDict(t.paragraphStyle, false)], [6, 0])])], [1, content.length])];
    return d([0, d([0, content], [5, d([0, paraRuns])], [6, d([0, styleRuns])], [7, 0], [10, d([0, 4], [2, true])])], [1, d([0, [d([0, i])]])]);
  });
  fontOf({ font: { name: 'MyriadPro-Regular' } });
  const normal = styleDict({ fontSize: 12, autoLeading: true, fillColor: { r: 0, g: 0, b: 0 } }, 1), normalPara = paraDict({ justification: 'left' }, true);
  const resources = d(
    [1, d([0, fonts.map((n) => d([0, d([99, new Name('CoolTypeFont')], [0, d([0, n], [2, 0])])]))])],
    [2, d([0, [d([0, d([0, ''])])]], [1, [d([0, 0])]])],
    [3, d([0, MOJIKUMI.map(([n, k]) => d([0, d([0, n], [5, d([0, 0], [3, k])])]))], [1, MOJIKUMI.map((_, i) => d([0, i]))])],
    [4, d([0, KINSOKU.map(([n, a, b, c, h, k]) => d([0, d([0, n], [5, d([0, a], [1, b], [2, c], [3, h], [4, k])])]))], [1, KINSOKU.map((_, i) => d([0, i]))])],
    [5, d([0, [d([0, d([0, 'Normal RGB'], [6, normal])])]], [1, [d([0, 0])]])],
    [6, d([0, [d([0, d([0, 'Normal RGB'], [5, normalPara], [6, 0])])]], [1, [d([0, 0])]])],
    [8, d([0, items.map((it) => frameDict(it.frame))])],
  );
  const settings = d([0, d([0, 0], [1, HIDDEN.map(([c, k]) => d([0, c], [1, k]))])], [1, 0], [2, 0], [3, r(0.583)], [4, r(0.333)], [5, r(0.583)], [6, r(0.333)], [7, r(0.7)], [8, true]);
  const out: number[] = [];
  put(d([98, d([0, 7])], [0, resources], [1, d([0, settings], [1, objects], [2, normal], [3, normalPara])]), out);
  return Uint8Array.from(out.slice(2, -3));
}
