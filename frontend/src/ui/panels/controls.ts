import { clamp } from '../../engine';
import { curveValue } from '../../engine/filters-lib/distort';
import { el, q, setChecked, setStyleVar, setText, setValue } from '../dom';
import { enhanceSelect } from '../dropdown';

export interface Row<T> { el: HTMLElement; set(v: T): void }

export const fmt = (v: number): string => String(Number(v.toFixed(3)));

/** True for a value that is a direction in degrees: a key or label naming an angle, rotation or direction. */
export const isAngleParam = (key: string, label: string): boolean => key === 'angle' || (/\b(angle|rotation|direction)\b/i.test(label) && /°|°|deg/i.test(label));

/** An angle as a wheel with its number beside it (issue #59): drag the wheel, Shift steps by 15 degrees; arrows on the
 *  wheel step by one, Shift by 15; the box takes a typed value. Counter-clockwise from the right, as every angle in
 *  formvis. Only the hand's turn and the box's value are written. */
export function angleControl(min: number, max: number, onInput: (v: number) => void, step = 1, label = 'Angle'): { el: HTMLElement; input: HTMLInputElement; set(v: number): void } {
  const root = el(`<div class="cv-angle-ctl"><span class="cv-angle-wheel" role="slider" tabindex="0" aria-valuemin="${min}" aria-valuemax="${max}"><span class="cv-angle-hand"></span></span><input class="cv-num" type="number" min="${min}" max="${max}" step="${step}"></div>`);
  const wheel = q(root, '.cv-angle-wheel'), box = q(root, 'input') as HTMLInputElement;
  wheel.setAttribute('aria-label', label); box.setAttribute('aria-label', `${label} value`);
  const show = (v: number): void => { setStyleVar(wheel, '--cv-angle', `${-v}deg`); wheel.setAttribute('aria-valuenow', fmt(v)); };
  const put = (v: number): void => { const c = clamp(Math.round(v / step) * step, min, max); show(c); box.value = fmt(c); onInput(c); };
  const fromPointer = (e: PointerEvent): number => {
    const r = wheel.getBoundingClientRect();
    let deg = (Math.atan2(-(e.clientY - (r.top + r.height / 2)), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
    if (e.shiftKey) deg = Math.round(deg / 15) * 15;
    if (min >= 0 && deg < 0) deg += 360;
    return deg;
  };
  let id = -1;
  wheel.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; id = e.pointerId; wheel.setPointerCapture(id); wheel.focus(); put(fromPointer(e)); e.preventDefault(); });
  wheel.addEventListener('pointermove', (e) => { if (e.pointerId === id) put(fromPointer(e)); });
  const end = (e: PointerEvent): void => { if (e.pointerId !== id) return; id = -1; if (wheel.hasPointerCapture(e.pointerId)) wheel.releasePointerCapture(e.pointerId); box.dispatchEvent(new Event('change', { bubbles: true })); };
  wheel.addEventListener('pointerup', end);
  wheel.addEventListener('pointercancel', end);
  wheel.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    put((Number(box.value) || 0) + d * (e.shiftKey ? 15 : step));
  });
  box.addEventListener('change', () => { const v = box.valueAsNumber; if (Number.isFinite(v)) put(v); });
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); box.blur(); } });
  return { el: root, input: box, set(v) { show(v); setValue(box, fmt(v)); } };
}

export function angleRow(label: string, min: number, max: number, onInput: (v: number) => void, limits: { def?: number; step?: number } = {}): Row<number> & { input: HTMLInputElement } {
  const root = el('<div class="cv-field cv-angle"><span></span></div>');
  setText(q(root, 'span'), label);
  const ctl = angleControl(min, max, onInput, limits.step ?? 1, label);
  root.appendChild(ctl.el);
  if (limits.def !== undefined) {
    const def = limits.def;
    const lab = q(root, 'span');
    lab.title = 'Double-click to reset';
    lab.addEventListener('dblclick', () => { ctl.set(def); onInput(def); });
  }
  return { el: root, input: ctl.input, set: ctl.set };
}

/** A range as one gradient bar with triangle handles beneath it (issue #59): Blend If, Levels, Threshold, Limit to.
 *  `ramp` is the bar's CSS gradient. Handles keep their order; a pair (Blend If's halves) moves together while it sits
 *  on one spot, and Alt pulls one half away. `fields` shows a box per handle under the bar. `moved` is the handle
 *  that moved, so a caller can keep a dependent handle (Levels' midtones) where it belongs. */
export function rangeControl(min: number, max: number, count: number, onInput: (v: number[], moved: number) => void, opts: { ramp?: string; pairs?: Array<[number, number]>; step?: number; fields?: boolean; label?: string; mid?: number } = {}): { el: HTMLElement; set(v: number[]): void; bar: HTMLElement } {
  const step = opts.step ?? 1, label = opts.label ?? 'Range';
  const root = el(`<div class="cv-range-ctl"><div class="cv-range-bar"></div><div class="cv-range-track"></div><div class="cv-range-nums"></div></div>`);
  const bar = q(root, '.cv-range-bar'), track = q(root, '.cv-range-track'), nums = q(root, '.cv-range-nums');
  setStyleVar(bar, '--cv-ramp', opts.ramp ?? 'linear-gradient(to right, #000, #fff)');
  let vals = Array.from({ length: count }, (_, i) => min + ((max - min) * i) / Math.max(1, count - 1));
  const handles = vals.map((_, i) => {
    const h = el(`<span class="cv-range-handle${opts.mid === i ? ' is-mid' : ''}" role="slider" tabindex="0" aria-valuemin="${min}" aria-valuemax="${max}"></span>`);
    h.setAttribute('aria-label', `${label} ${i + 1}`);
    track.appendChild(h);
    return h;
  });
  const boxes = opts.fields === false ? [] : vals.map((_, i) => {
    const b = el<HTMLInputElement>(`<input class="cv-num" type="number" min="${min}" max="${max}" step="${step}">`);
    b.setAttribute('aria-label', `${label} ${i + 1} value`);
    b.addEventListener('change', () => { const v = b.valueAsNumber; if (Number.isFinite(v)) move(i, v, false); });
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); b.blur(); } });
    nums.appendChild(b);
    return b;
  });
  const partner = (i: number): number => { const p = opts.pairs?.find((x) => x.includes(i)); return p ? (p[0] === i ? p[1] : p[0]) : -1; };
  const paint = (): void => {
    vals.forEach((v, i) => {
      setStyleVar(handles[i], '--at', String((v - min) / (max - min || 1)));
      handles[i].setAttribute('aria-valuenow', fmt(v));
      const p = partner(i);
      handles[i].classList.toggle('is-split', p >= 0 && vals[p] !== v);
      handles[i].classList.toggle('is-left', p >= 0 && p > i);
      if (boxes[i]) setValue(boxes[i], fmt(v));
    });
  };
  const move = (i: number, v: number, alone: boolean): void => {
    const p = partner(i), together = p >= 0 && !alone && vals[p] === vals[i];
    const set = together ? [Math.min(i, p), Math.max(i, p)] : [i];
    const lo = set[0] > 0 ? vals[set[0] - 1] : min, hi = set[set.length - 1] < count - 1 ? vals[set[set.length - 1] + 1] : max;
    const c = clamp(Math.round(v / step) * step, lo, hi);
    for (const k of set) vals[k] = c;
    paint();
    onInput(vals.slice(), i);
  };
  const valueAt = (x: number): number => { const r = track.getBoundingClientRect(); return min + clamp((x - r.left) / Math.max(1, r.width), 0, 1) * (max - min); };
  let grab = -1, alone = false, pid = -1;
  track.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const v = valueAt(e.clientX), hit = handles.indexOf(e.target as HTMLElement);
    const near = hit >= 0 ? hit : vals.reduce((b, x, i) => (Math.abs(x - v) < Math.abs(vals[b] - v) ? i : b), 0);
    const p = partner(near);
    grab = p >= 0 && vals[p] === vals[near] && e.altKey ? (v < vals[near] ? Math.min(near, p) : Math.max(near, p)) : near;
    alone = e.altKey;
    pid = e.pointerId;
    track.setPointerCapture(pid);
    handles[grab].focus();
    move(grab, v, alone);
    e.preventDefault();
  });
  track.addEventListener('pointermove', (e) => { if (e.pointerId === pid && grab >= 0) move(grab, valueAt(e.clientX), alone); });
  const end = (e: PointerEvent): void => { if (e.pointerId !== pid) return; grab = -1; pid = -1; if (track.hasPointerCapture(e.pointerId)) track.releasePointerCapture(e.pointerId); root.dispatchEvent(new Event('change', { bubbles: true })); };
  track.addEventListener('pointerup', end);
  track.addEventListener('pointercancel', end);
  handles.forEach((h, i) => h.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    move(i, vals[i] + d * step * (e.shiftKey ? 10 : 1), e.altKey);
  }));
  paint();
  return { el: root, bar, set(v) { if (grab >= 0) return; vals = vals.map((x, i) => (typeof v[i] === 'number' ? v[i] : x)); paint(); } };
}

export function rangeRow(label: string, min: number, max: number, count: number, onInput: (v: number[], moved: number) => void, opts: { ramp?: string; pairs?: Array<[number, number]>; step?: number; fields?: boolean; mid?: number } = {}): Row<number[]> & { bar: HTMLElement } {
  const root = el('<div class="cv-field cv-range"><span></span></div>');
  setText(q(root, 'span'), label);
  const ctl = rangeControl(min, max, count, onInput, { ...opts, label });
  root.appendChild(ctl.el);
  return { el: root, set: ctl.set, bar: ctl.bar };
}

export function sliderRow(label: string, min: number, max: number, step: number, onInput: (v: number) => void, limits: { min?: number; max?: number; def?: number; log?: boolean } = {}): Row<number> {
  const lo = limits.min ?? min, hi = limits.max ?? max;
  // Logarithmic: the track runs 0 to 1000 and a position maps to min * (max / min) ^ (position / 1000), so small values get room.
  const log = limits.log === true && min > 0 && max > min;
  const toPos = (v: number): number => (log ? Math.round((1000 * Math.log(clamp(v, min, max) / min)) / Math.log(max / min)) : v);
  const fromPos = (p: number): number => (log ? clamp(Number((min * Math.pow(max / min, p / 1000)).toPrecision(3)), min, max) : p);
  const root = el(`<div class="cv-field cv-slider"><span></span><div class="cv-slider-ctl"><input type="range" min="${log ? 0 : min}" max="${log ? 1000 : max}" step="${log ? 1 : step}"><input class="cv-num" type="number" min="${lo}" max="${hi}" step="${step}"></div></div>`);
  setText(q(root, 'span'), label);
  const range = q(root, 'input[type="range"]') as HTMLInputElement;
  const box = q(root, 'input.cv-num') as HTMLInputElement;
  range.setAttribute('aria-label', label); box.setAttribute('aria-label', `${label} value`);   // named for assistive technology (1.53.4)
  const fill = (): void => { const lo2 = Number(range.min), span = Number(range.max) - lo2; range.style.setProperty('--pct', `${span > 0 ? clamp(((range.valueAsNumber - lo2) / span) * 100, 0, 100) : 0}%`); };
  range.addEventListener('input', fill);
  range.addEventListener('input', () => {
    const v = fromPos(range.valueAsNumber);
    box.value = fmt(v);
    onInput(v);
  });
  box.addEventListener('change', () => {
    const raw = box.valueAsNumber;
    if (!Number.isFinite(raw)) return;
    const v = clamp(raw, lo, hi);
    box.value = fmt(v);
    range.value = String(toPos(v));
    fill();
    onInput(v);
  });
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); box.blur(); } });
  if (limits.def !== undefined) {
    const def = limits.def;
    const reset = (): void => { range.value = String(toPos(def)); fill(); box.value = fmt(def); onInput(def); };
    q(root, 'span').addEventListener('dblclick', reset);
    range.addEventListener('dblclick', reset);
    q(root, 'span').title = 'Double-click to reset';
  }
  // Scrubbable label: a horizontal drag on the label moves the value across the slider's span in about 250 px; Shift is ten times faster, Alt ten times finer.
  const lab = q(root, 'span');
  let scrub: { x: number; v: number; id: number; on: boolean } | null = null;
  lab.classList.add('cv-scrub');
  lab.addEventListener('pointerdown', (e) => { if (e.button === 0) { scrub = { x: e.clientX, v: range.valueAsNumber, id: e.pointerId, on: false }; lab.setPointerCapture(e.pointerId); } });
  lab.addEventListener('pointermove', (e) => {
    if (!scrub || e.pointerId !== scrub.id) return;
    const dx = e.clientX - scrub.x;
    if (!scrub.on) { if (Math.abs(dx) < 3) return; scrub.on = true; }
    const per = ((log ? 1000 : max - min) / 250) * (e.shiftKey ? 10 : e.altKey ? 0.1 : 1);
    range.value = log ? String(clamp(Math.round(scrub.v + dx * per), 0, 1000)) : String(clamp(Number((Math.round((scrub.v + dx * per) / step) * step).toFixed(6)), min, max));
    range.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const endScrub = (e: PointerEvent): void => { if (lab.hasPointerCapture(e.pointerId)) lab.releasePointerCapture(e.pointerId); scrub = null; };
  lab.addEventListener('pointerup', endScrub);
  lab.addEventListener('pointercancel', endScrub);
  fill();
  return { el: root, set(v) { range.value = String(toPos(v)); fill(); setValue(box, fmt(v)); } };
}

/** With `onHover`, the choices show as the hover-preview menu: the value under the pointer or arrow keys, null when it closes. */
export function selectRow(label: string, options: ReadonlyArray<readonly [string, string]>, onChange: (v: string) => void, onHover?: (v: string | null) => void, thumb?: (value: string, c: CanvasRenderingContext2D, w: number, h: number) => void): Row<string> {
  const root = el('<label class="cv-field"><span></span><select class="cv-input"></select></label>');
  setText(q(root, 'span'), label);
  const sel = q(root, 'select') as HTMLSelectElement;
  for (const [v, t] of options) sel.add(new Option(t, v));
  sel.addEventListener('change', () => onChange(sel.value));
  if (onHover || thumb) enhanceSelect(sel, { onHover, thumb });
  return { el: root, set(v) { if (sel.value !== v) sel.value = v; } };
}

export function checkRow(label: string, onChange: (v: boolean) => void): Row<boolean> {
  const root = el('<label class="cv-field cv-check"><span></span><input type="checkbox"></label>');
  setText(q(root, 'span'), label);
  const box = q(root, 'input') as HTMLInputElement;
  box.addEventListener('change', () => onChange(box.checked));
  return { el: root, set(v) { setChecked(box, v); } };
}

const TOGGLE_TRACK = '<span class="cv-toggle-track"><span class="cv-toggle-knob"></span></span>';

export function toggleRow(label: string, onChange: (v: boolean) => void): Row<boolean> {
  const root = el(`<label class="cv-field cv-toggle-row"><span></span><span class="cv-toggle"><input type="checkbox">${TOGGLE_TRACK}</span></label>`);
  setText(q(root, 'span'), label);
  const box = q(root, 'input') as HTMLInputElement;
  box.addEventListener('change', () => onChange(box.checked));
  return { el: root, set(v) { setChecked(box, v); } };
}

export function toggleOf(box: HTMLInputElement): HTMLLabelElement {
  const node = el<HTMLLabelElement>(`<label class="cv-toggle">${TOGGLE_TRACK}</label>`);
  node.prepend(box);
  return node;
}

export function colorRow(label: string, onChange: (hex: string) => void): Row<string> {
  const root = el('<label class="cv-field"><span></span><input class="cv-input cv-color" type="color"></label>');
  setText(q(root, 'span'), label);
  const inp = q(root, 'input') as HTMLInputElement;
  inp.addEventListener('input', () => onChange(inp.value));
  return { el: root, set(v) { setValue(inp, v); } };
}

export function matrixRow(label: string, size: number, min: number, max: number, onInput: (v: number[]) => void): Row<number[]> {
  const node = el('<div class="cv-field"><span></span><div class="cv-matrix"></div></div>');
  setText(q(node, 'span'), label);
  const grid = q(node, '.cv-matrix');
  const cells = Array.from({ length: size * size }, (_, i) => {
    const input = el<HTMLInputElement>(`<input class="cv-input" type="number" min="${min}" max="${max}" step="1">`);
    input.setAttribute('aria-label', `${label} row ${Math.floor(i / size) + 1} column ${(i % size) + 1}`);
    grid.appendChild(input);
    return input;
  });
  const read = (): number[] => cells.map((c) => { const v = Math.round(Number(c.value)); return Number.isFinite(v) ? clamp(v, min, max) : 0; });
  for (const c of cells) c.addEventListener('input', () => onInput(read()));
  return { el: node, set: (v) => { cells.forEach((c, i) => setValue(c, String(v[i] ?? 0))); } };
}

/** A curve box for flat pairs of position (0 to 1, down the box) and value (min to max, across it). Drag a point, click the
 *  box to add one, double-click or Delete to remove one; the end points keep their positions. The nodes are built once. */
export function curveRow(label: string, min: number, max: number, onInput: (v: number[]) => void): Row<number[]> {
  const NS = 'http://www.w3.org/2000/svg', W = 200, H = 150;
  const root = el('<div class="cv-field"><span></span><svg class="cv-shape-curve" viewBox="0 0 200 150" role="group"></svg></div>'), svg = q(root, 'svg') as unknown as SVGSVGElement;
  setText(q(root, 'span'), label);
  svg.setAttribute('aria-label', label);
  const make = <K extends keyof SVGElementTagNameMap>(tag: K, cls: string): SVGElementTagNameMap[K] => { const n = document.createElementNS(NS, tag); n.setAttribute('class', cls); svg.appendChild(n); return n; };
  const axis = make('line', 'cv-shape-axis'), line = make('path', 'cv-shape-line');
  axis.setAttribute('x1', String(W / 2)); axis.setAttribute('x2', String(W / 2)); axis.setAttribute('y1', '0'); axis.setAttribute('y2', String(H));
  let pts: number[][] = [[0, 0], [1, 0]];
  const dots: SVGCircleElement[] = [];
  const X = (v: number): number => ((v - min) / (max - min)) * W, Y = (t: number): number => t * H;
  const flat = (): number[] => pts.flatMap((p) => [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 10) / 10]);
  const paint = (): void => {
    while (dots.length < pts.length) { const d = make('circle', 'cv-shape-dot'); d.setAttribute('r', '5'); d.setAttribute('tabindex', '0'); dots.push(d); }
    while (dots.length > pts.length) dots.pop()?.remove();
    pts.forEach((p, i) => { dots[i].setAttribute('cx', X(p[1]).toFixed(1)); dots[i].setAttribute('cy', Y(p[0]).toFixed(1)); dots[i].setAttribute('aria-label', `${label} point ${i + 1}`); });
    const flatPts = flat();
    let d = '';
    for (let i = 0; i <= 60; i++) { const t = i / 60; d += `${i ? 'L' : 'M'}${X(curveValue(flatPts, t)).toFixed(1)} ${Y(t).toFixed(1)}`; }
    line.setAttribute('d', d);
  };
  const at = (e: PointerEvent): [number, number] => {
    const r = svg.getBoundingClientRect();
    return [clamp((e.clientY - r.top) / Math.max(1, r.height), 0, 1), clamp(min + ((e.clientX - r.left) / Math.max(1, r.width)) * (max - min), min, max)];
  };
  let drag = -1;
  svg.addEventListener('pointerdown', (e) => {
    const hit = dots.indexOf(e.target as SVGCircleElement), [t, v] = at(e);
    if (hit < 0) {
      if (pts.length >= 16) return;
      let k = pts.findIndex((p) => p[0] > t);
      if (k < 1) k = pts.length - 1;
      pts.splice(k, 0, [t, v]);
      drag = k;
      paint();
      onInput(flat());
    } else drag = hit;
    svg.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  svg.addEventListener('pointermove', (e) => {
    if (drag < 0) return;
    const [t, v] = at(e), last = pts.length - 1;
    pts[drag] = [drag === 0 ? 0 : drag === last ? 1 : clamp(t, pts[drag - 1][0] + 0.01, pts[drag + 1][0] - 0.01), v];
    paint();
    onInput(flat());
  });
  const drop = (): void => { drag = -1; };
  svg.addEventListener('pointerup', drop);
  svg.addEventListener('pointercancel', drop);
  const remove = (i: number): void => { if (i > 0 && i < pts.length - 1) { pts.splice(i, 1); paint(); onInput(flat()); } };
  svg.addEventListener('dblclick', (e) => remove(dots.indexOf(e.target as SVGCircleElement)));
  svg.addEventListener('keydown', (e) => {
    const i = dots.indexOf(e.target as SVGCircleElement);
    if (i < 0) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(i); return; }
    const step = e.shiftKey ? 10 : 1, dv = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0;
    if (!dv) return;
    e.preventDefault();
    pts[i] = [pts[i][0], clamp(pts[i][1] + dv, min, max)];
    paint();
    onInput(flat());
  });
  paint();
  return { el: root, set(v) {
    const next: number[][] = [];
    for (let i = 0; i + 1 < v.length; i += 2) next.push([v[i], v[i + 1]]);
    if (next.length >= 2) pts = next;
    paint();
  } };
}

export function numberRow(label: string, min: number, max: number, step: number, onChange: (v: number) => void): Row<number> & { input: HTMLInputElement } {
  const root = el(`<label class="cv-field"><span></span><input class="cv-input" type="number" min="${min}" max="${max}" step="${step}"></label>`);
  setText(q(root, 'span'), label);
  const input = q(root, 'input') as HTMLInputElement;
  input.addEventListener('input', () => { const v = input.valueAsNumber; if (Number.isFinite(v)) onChange(v); });
  return { el: root, input, set(v) { setValue(input, fmt(v)); } };
}
