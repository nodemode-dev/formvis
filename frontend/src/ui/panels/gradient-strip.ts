import type { RGB } from '../../engine';
import { clampMid, colorAt, sampleStops, type GradientPreset } from '../../engine/gradients';
import { el, q, setDisabled, setText, setValue } from '../dom';
import { icon } from '../icons';

export interface StripColorStop { at: number; color: RGB; mid?: number }
export interface StripOpacityStop { at: number; alpha: number; mid?: number }
export interface StripModel { stops: StripColorStop[]; ops: StripOpacityStop[] }
type Kind = 'c' | 'o' | 'cm' | 'om';
const SH = 14, MIN = 0.05, MAX = 0.95;
const hex = (c: RGB): string => `#${[c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const rgbOf = (h: string): RGB => ({ r: parseInt(h.slice(1, 3), 16) || 0, g: parseInt(h.slice(3, 5), 16) || 0, b: parseInt(h.slice(5, 7), 16) || 0 });
const BLACK = { r: 0, g: 0, b: 0 };

export const stripPreset = (m: StripModel, smooth = 0): GradientPreset => ({ id: '', label: '', stops: m.stops.map((s) => ({ at: s.at, color: s.color, alpha: 1, ...(s.mid !== undefined ? { mid: s.mid } : {}) })), ...(m.ops.length ? { opacityStops: m.ops } : {}), ...(smooth > 0 ? { smooth } : {}) });

/** A model from stops that each carry a colour and an alpha (fill layers, Gradient Overlay, Stroke, Gradient Map): one
 *  opacity pair when every alpha is the same, else an opacity stop at each colour stop. */
export function modelOf(list: ReadonlyArray<{ at: number; color: RGB; alpha?: number; mid?: number }>): StripModel {
  const s = [...list].sort((a, b) => a.at - b.at);
  const a0 = s[0]?.alpha ?? 1, flat = s.every((x) => (x.alpha ?? 1) === a0);
  return {
    stops: s.map((x) => ({ at: x.at, color: { ...x.color }, ...(x.mid !== undefined && x.mid !== 0.5 ? { mid: x.mid } : {}) })),
    ops: flat ? [{ at: 0, alpha: a0 }, { at: 1, alpha: a0 }] : s.map((x) => ({ at: x.at, alpha: x.alpha ?? 1 })),
  };
}

/** The model back as one list of stops with colour, alpha and midpoint, at every colour and opacity stop's place. A
 *  colour stop's midpoint is kept while no opacity stop falls inside its stretch. */
export function stopsOf(m: StripModel): Array<{ at: number; color: RGB; alpha: number; mid?: number }> {
  const dense = sampleStops(stripPreset(m), BLACK, BLACK), cols = [...m.stops].sort((a, b) => a.at - b.at);
  const marks = [...new Set([...cols.map((s) => s.at), ...m.ops.map((s) => s.at)])].sort((a, b) => a - b);
  return marks.map((at, i) => {
    const c = colorAt(dense, at), own = cols.findIndex((s) => s.at === at), next = marks[i + 1];
    const mid = own >= 0 && cols[own + 1] && cols[own + 1].at === next && clampMid(cols[own].mid) !== 0.5 ? cols[own].mid : undefined;
    return { at, color: { r: Math.round(c[0]), g: Math.round(c[1]), b: Math.round(c[2]) }, alpha: Math.round((c[3] / 255) * 1000) / 1000, ...(mid !== undefined ? { mid } : {}) };
  });
}

/** As stopsOf, for gradients drawn without midpoints (shape fills and strokes): each bent midpoint becomes a stop of its own at
 *  its place, with the colour and alpha the gradient has there. */
export function plainStops(m: StripModel): Array<{ at: number; color: RGB; alpha: number }> {
  const dense = sampleStops(stripPreset(m), BLACK, BLACK), out: Array<{ at: number; color: RGB; alpha: number }> = [];
  const list = stopsOf(m);
  list.forEach((s, i) => {
    out.push({ at: s.at, color: s.color, alpha: s.alpha });
    const nx = list[i + 1];
    if (!nx || s.mid === undefined) return;
    const at = s.at + (nx.at - s.at) * clampMid(s.mid), c = colorAt(dense, at);
    out.push({ at, color: { r: Math.round(c[0]), g: Math.round(c[1]), b: Math.round(c[2]) }, alpha: c[3] / 255 });
  });
  return out;
}

/** The one gradient editor (issue #59), used wherever a gradient is edited: the bar, colour stops below it and opacity
 *  stops above it (click to add, drag to move, drag away or Delete to remove), a midpoint diamond between each pair,
 *  and the chosen stop's Color, Opacity and Location. Built once; a value change repaints the three canvases and
 *  writes the fields in place. `opacity: false` drops the opacity row for gradients that have none (Gradient Map). */
export class GradientStrip {
  readonly el: HTMLElement;
  private m: StripModel = { stops: [{ at: 0, color: { ...BLACK } }, { at: 1, color: { r: 255, g: 255, b: 255 } }], ops: [{ at: 0, alpha: 1 }, { at: 1, alpha: 1 }] };
  private pick: { kind: Kind; i: number } = { kind: 'c', i: 0 };
  private drag = -1;
  private smooth = 0;
  private readonly opStrip: HTMLCanvasElement;
  private readonly bar: HTMLCanvasElement;
  private readonly colStrip: HTMLCanvasElement;
  private readonly color: HTMLInputElement;
  private readonly alpha: HTMLInputElement;
  private readonly loc: HTMLInputElement;
  private readonly locName: HTMLElement;
  private readonly del: HTMLButtonElement;

  constructor(private readonly onChange: (m: StripModel) => void, private readonly opts: { opacity?: boolean; label?: string } = {}) {
    const withOps = opts.opacity !== false;
    this.el = el(`<div class="cv-gstrip">
      <canvas class="cv-gstrip-stops cv-gstrip-ops"${withOps ? '' : ' hidden'}></canvas>
      <canvas class="cv-gstrip-bar"></canvas>
      <canvas class="cv-gstrip-stops cv-gstrip-cols"></canvas>
      <div class="cv-gstrip-fields">
        <label class="cv-gstrip-field"><span>Color</span><input class="cv-input cv-color" type="color"></label>
        <label class="cv-gstrip-field"${withOps ? '' : ' hidden'}><span>Opacity</span><span class="cv-gstrip-num"><input class="cv-num" type="number" min="0" max="100" step="1"><em>%</em></span></label>
        <label class="cv-gstrip-field"><span class="cv-gstrip-locname">Location</span><span class="cv-gstrip-num"><input class="cv-num" type="number" min="0" max="100" step="1"><em>%</em></span></label>
        <button class="cv-icon-btn cv-gstrip-del" type="button" title="Delete the stop" aria-label="Delete the stop">${icon('delete', 14)}</button>
      </div></div>`);
    this.el.setAttribute('aria-label', opts.label ?? 'Gradient');
    this.opStrip = q<HTMLCanvasElement>(this.el, '.cv-gstrip-ops');
    this.bar = q<HTMLCanvasElement>(this.el, '.cv-gstrip-bar');
    this.colStrip = q<HTMLCanvasElement>(this.el, '.cv-gstrip-cols');
    const fields = this.el.querySelectorAll<HTMLInputElement>('.cv-gstrip-fields input');
    [this.color, this.alpha, this.loc] = [fields[0], fields[1], fields[2]];
    this.locName = q(this.el, '.cv-gstrip-locname');
    this.del = q<HTMLButtonElement>(this.el, '.cv-gstrip-del');
    this.color.addEventListener('input', () => { const s = this.pick.kind === 'c' ? this.m.stops[this.pick.i] : null; if (s) { s.color = rgbOf(this.color.value); this.changed(); } });
    this.alpha.addEventListener('change', () => { const s = this.pick.kind === 'o' ? this.m.ops[this.pick.i] : null, v = this.alpha.valueAsNumber; if (s && Number.isFinite(v)) { s.alpha = Math.min(100, Math.max(0, v)) / 100; this.changed(); } });
    this.loc.addEventListener('change', () => {
      const v = this.loc.valueAsNumber, s = this.cur();
      if (!s || !Number.isFinite(v)) return;
      if (this.pick.kind === 'cm' || this.pick.kind === 'om') s.mid = Math.min(MAX, Math.max(MIN, v / 100));
      else { s.at = Math.min(100, Math.max(0, v)) / 100; this.resort(); }
      this.changed();
    });
    for (const f of [this.alpha, this.loc]) f.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); f.blur(); } });
    this.del.addEventListener('click', () => this.remove());
    this.bind(this.colStrip, false);
    this.bind(this.opStrip, true);
    for (const c of [this.opStrip, this.colStrip]) {
      c.tabIndex = 0;
      c.addEventListener('keydown', (e) => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.remove(); } });
    }
    new ResizeObserver(() => this.draw()).observe(this.bar);
  }

  /** Shows `m`; skipped mid-drag so the stop under the pointer is not pulled back. */
  set(m: StripModel, smooth = 0): void {
    if (this.drag >= 0) return;
    this.m = { stops: m.stops.map((s) => ({ ...s, color: { ...s.color } })).sort((a, b) => a.at - b.at), ops: m.ops.map((s) => ({ ...s })).sort((a, b) => a.at - b.at) };
    this.smooth = smooth;
    this.sync();
  }

  value(): StripModel { return { stops: this.m.stops.map((s) => ({ ...s, color: { ...s.color } })), ops: this.m.ops.map((s) => ({ ...s })) }; }

  private cur(): StripColorStop | StripOpacityStop | undefined { return (this.pick.kind === 'c' || this.pick.kind === 'cm' ? this.m.stops : this.m.ops)[this.pick.i]; }

  private resort(): void {
    const s = this.cur();
    this.m.stops.sort((a, b) => a.at - b.at); this.m.ops.sort((a, b) => a.at - b.at);
    if (s) this.pick.i = Math.max(0, (this.pick.kind === 'c' || this.pick.kind === 'cm' ? this.m.stops : this.m.ops).indexOf(s as never));
  }

  private changed(): void { this.sync(); this.onChange(this.value()); }

  private remove(): void {
    const k = this.pick.kind, list: Array<StripColorStop | StripOpacityStop> = k === 'c' ? this.m.stops : this.m.ops;
    if ((k !== 'c' && k !== 'o') || list.length <= (k === 'c' ? 2 : 1)) return;
    list.splice(this.pick.i, 1);
    this.pick.i = Math.min(this.pick.i, list.length - 1);
    this.changed();
  }

  private sync(): void {
    const k = this.pick.kind, list = k === 'c' || k === 'cm' ? this.m.stops : this.m.ops;
    this.pick.i = Math.max(0, Math.min(this.pick.i, list.length - 1 - (k === 'cm' || k === 'om' ? 1 : 0)));
    const s = list[this.pick.i], mid = k === 'cm' || k === 'om';
    setDisabled(this.color, k !== 'c');
    setDisabled(this.alpha, k !== 'o');
    setDisabled(this.del, mid || list.length <= (k === 'c' ? 2 : 1));
    setText(this.locName, mid ? 'Midpoint' : 'Location');
    if (k === 'c' && s && 'color' in s) setValue(this.color, hex(s.color));
    if (k === 'o' && s && 'alpha' in s) setValue(this.alpha, String(Math.round(s.alpha * 100)));
    if (s) setValue(this.loc, String(Math.round((mid ? clampMid(s.mid) : s.at) * 100)));
    this.draw();
  }

  private size(c: HTMLCanvasElement): [number, number, number] {
    const dpr = window.devicePixelRatio || 1, w = Math.max(1, Math.round(c.clientWidth * dpr)), h = Math.max(1, Math.round(c.clientHeight * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return [w, h, dpr];
  }

  private draw(): void {
    const g = this.bar.getContext('2d');
    if (!g) return;
    const [W, H] = this.size(this.bar);
    const dense = sampleStops(stripPreset(this.m, this.smooth), BLACK, BLACK), img = g.createImageData(W, H), cell = Math.max(4, Math.round(H / 3));
    for (let x = 0; x < W; x++) {
      const c = colorAt(dense, x / Math.max(1, W - 1)), a = c[3] / 255;
      for (let y = 0; y < H; y++) {
        const chk = (Math.floor(x / cell) + Math.floor(y / cell)) % 2 ? 200 : 255, k = (y * W + x) * 4;
        img.data[k] = c[0] * a + chk * (1 - a); img.data[k + 1] = c[1] * a + chk * (1 - a); img.data[k + 2] = c[2] * a + chk * (1 - a); img.data[k + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    const css = getComputedStyle(this.el), tok = (n: string, d: string): string => css.getPropertyValue(n).trim() || d;
    const accent = tok('--accent-color', '#f97316'), edge = tok('--text-muted', '#888'), ink = tok('--text-primary', '#f7f7f7');
    const strip = (c: HTMLCanvasElement, up: boolean, items: Array<{ at: number; fill: string; on: boolean }>, mids: Array<{ at: number; on: boolean }>): void => {
      const x2 = c.getContext('2d');
      if (!x2 || c.hidden) return;
      const [w, h, dpr] = this.size(c), pad = 7 * dpr, span = w - pad * 2;
      x2.clearRect(0, 0, w, h);
      for (const d of mids) {
        const x = pad + d.at * span, y = up ? h - 4 * dpr : 4 * dpr, r = 3.5 * dpr;
        x2.fillStyle = d.on ? accent : ink; x2.beginPath(); x2.moveTo(x, y - r); x2.lineTo(x + r, y); x2.lineTo(x, y + r); x2.lineTo(x - r, y); x2.closePath(); x2.fill();
      }
      for (const s of items) {
        const x = pad + s.at * span, tip = up ? 0 : h, base = up ? 5 * dpr : h - 5 * dpr, foot = up ? h - 9 * dpr : 9 * dpr;
        x2.fillStyle = s.fill; x2.strokeStyle = s.on ? accent : edge; x2.lineWidth = (s.on ? 2 : 1) * dpr;
        x2.beginPath(); x2.moveTo(x, tip); x2.lineTo(x + 5 * dpr, base); x2.lineTo(x + 5 * dpr, foot); x2.lineTo(x - 5 * dpr, foot); x2.lineTo(x - 5 * dpr, base); x2.closePath(); x2.fill(); x2.stroke();
      }
    };
    const midsOf = (l: Array<{ at: number; mid?: number }>, kind: Kind): Array<{ at: number; on: boolean }> => l.slice(0, -1).map((s, i) => ({ at: s.at + (l[i + 1].at - s.at) * clampMid(s.mid), on: this.pick.kind === kind && this.pick.i === i }));
    strip(this.colStrip, true, this.m.stops.map((s, i) => ({ at: s.at, fill: hex(s.color), on: this.pick.kind === 'c' && this.pick.i === i })), midsOf(this.m.stops, 'cm'));
    strip(this.opStrip, false, this.m.ops.map((s, i) => { const v = Math.round(255 * (1 - s.alpha)); return { at: s.at, fill: `rgb(${v}, ${v}, ${v})`, on: this.pick.kind === 'o' && this.pick.i === i }; }), midsOf(this.m.ops, 'om'));
  }

  private bind(c: HTMLCanvasElement, opacity: boolean): void {
    const stopKind: Kind = opacity ? 'o' : 'c', midKind: Kind = opacity ? 'om' : 'cm';
    const list = (): Array<StripColorStop | StripOpacityStop> => (opacity ? this.m.ops : this.m.stops);
    const at = (e: PointerEvent): { u: number; near: boolean; away: number } => {
      const r = c.getBoundingClientRect(), pad = 7, y = (e.clientY - r.top) / Math.max(1, r.height);
      return { u: Math.min(1, Math.max(0, (e.clientX - r.left - pad) / Math.max(1, r.width - pad * 2))), near: opacity ? y < 0.45 : y > 0.55, away: opacity ? r.top - e.clientY : e.clientY - r.bottom };
    };
    c.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const { u, near } = at(e), r = c.getBoundingClientRect(), tol = 8 / Math.max(1, r.width), l = list();
      const midHit = near ? l.findIndex((x, i) => i + 1 < l.length && Math.abs(x.at + (l[i + 1].at - x.at) * clampMid(x.mid) - u) <= tol) : -1;
      if (midHit >= 0) this.pick = { kind: midKind, i: midHit };
      else {
        let hit = l.findIndex((x) => Math.abs(x.at - u) <= tol);
        if (hit < 0) {
          const k = colorAt(sampleStops(stripPreset(this.m), BLACK, BLACK), u);
          if (opacity) this.m.ops.push({ at: u, alpha: Math.round((k[3] / 255) * 100) / 100 }); else this.m.stops.push({ at: u, color: { r: Math.round(k[0]), g: Math.round(k[1]), b: Math.round(k[2]) } });
          l.sort((a, b) => a.at - b.at);
          hit = l.findIndex((x) => x.at === u);
          this.pick = { kind: stopKind, i: hit };
          this.changed();
        }
        this.pick = { kind: stopKind, i: hit };
      }
      this.drag = e.pointerId;
      c.setPointerCapture(e.pointerId);
      c.focus();
      this.sync();
    });
    c.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.drag || (this.pick.kind !== stopKind && this.pick.kind !== midKind)) return;
      const l = list(), s = l[this.pick.i], { u } = at(e);
      if (!s) return;
      if (this.pick.kind === stopKind) { s.at = u; this.resort(); }
      else { const nx = l[this.pick.i + 1]; if (!nx) return; s.mid = Math.min(MAX, Math.max(MIN, nx.at > s.at ? (u - s.at) / (nx.at - s.at) : 0.5)); }
      this.sync();
      this.onChange(this.value());
    });
    const end = (e: PointerEvent): void => {
      if (e.pointerId !== this.drag) return;
      this.drag = -1;
      if (c.hasPointerCapture(e.pointerId)) c.releasePointerCapture(e.pointerId);
      if (this.pick.kind === stopKind && at(e).away > 24) this.remove();
      this.el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
  }
}
