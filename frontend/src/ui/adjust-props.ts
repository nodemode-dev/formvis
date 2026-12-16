import { ADJUSTMENT_LABELS, type Engine, type ID, type RGB } from '../engine';
import { GRADIENT_TYPES, allGradients, presetById, resolveStops } from '../engine/gradients';
import { allPatterns } from '../engine/patterns';
import type { FillContent, FillStop } from '../engine/types';
import { el, setHidden, setText } from './dom';
import { icon } from './icons';
import { AdjustPanel } from './panels/adjust-panel';
import { angleRow, checkRow, colorRow, numberRow, selectRow, sliderRow } from './panels/controls';
import { GradientStrip, modelOf, stopsOf } from './panels/gradient-strip';
import { patternThumb } from './panels/thumbs';

const head = (label: string, cls: string): HTMLButtonElement => el<HTMLButtonElement>(`<button class="cv-props-section ${cls}" type="button" aria-expanded="true" hidden>${icon('chevronDown', 12)}<span>${label}</span></button>`);

/** The Properties column's Adjustment section (issue #59): the active adjustment layer edited live by the Adjustment
 *  editor itself (Levels with its histogram, Curves, Hue/Saturation, Exposure, Gradient Map, Grain and every other kind,
 *  with Limit to), docked here instead of in a dialog. A run of edits is one undo step. Image > Adjustments keeps the
 *  dialog for the destructive commands. */
export function adjustSection(e: Engine): { head: HTMLButtonElement; body: HTMLElement; refresh: () => void } {
  const h = head('Adjustment', 'cv-props-adj-head');
  const body = el('<div class="cv-props-adj" hidden></div>');
  const editor = new AdjustPanel(e);
  body.appendChild(editor.dock());
  h.addEventListener('click', () => { h.setAttribute('aria-expanded', String(h.getAttribute('aria-expanded') !== 'true')); refresh(); });
  function refresh(): void {
    const a = e.activeLayer, kind = a?.adjustment && a.adjustment.kind !== 'filter' ? a.adjustment.kind : null;
    setHidden(h, !kind);
    if (kind) setText(h.querySelector('span'), ADJUSTMENT_LABELS[kind]);
    const fold = h.getAttribute('aria-expanded') === 'true';
    setHidden(body, !kind || !fold);
    editor.showLayer(kind && fold && a ? a.id : null);
  }
  return { head: h, body, refresh };
}

const hex = (c: RGB): string => `#${[c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const rgbOf = (h: string): RGB => ({ r: parseInt(h.slice(1, 3), 16) || 0, g: parseInt(h.slice(3, 5), 16) || 0, b: parseInt(h.slice(5, 7), 16) || 0 });
const presetStops = (e: Engine, id: string): FillStop[] => resolveStops(presetById(id), e.fg, e.bg, false).map((s) => ({ at: s.at, color: { ...s.rgb }, alpha: s.alpha }));

/** What Layer > New Fill Layer makes before it is edited in Properties: the foreground colour, the Gradient tool's
 *  gradient, or the Pattern Stamp's (else the first) pattern. */
export function newFillContent(e: Engine, kind: FillContent['kind']): FillContent {
  const pats = allPatterns();
  return kind === 'solid' ? { kind, color: { ...e.fg } }
    : kind === 'gradient' ? { kind, stops: presetStops(e, e.gradientSettings.style), style: 'linear', angle: 90, scale: 1, reverse: false, dither: false, align: true, offset: { x: 0, y: 0 } }
      : { kind, pattern: e.patternStampPattern && pats.some((p) => p.id === e.patternStampPattern) ? e.patternStampPattern : pats[0]?.id ?? 'builtin:checker', scale: 1, angle: 0, link: true, phase: { x: 0, y: 0 } };
}

/** The Properties column's fill section (issue #59): a Solid Color, Gradient Fill or Pattern Fill layer edited live,
 *  with the shared gradient editor and the angle wheel. Each change shows at once (engine.previewFill, nothing recorded);
 *  a run of changes is recorded as one Modify Fill Layer step after a short rest or on a change event. Every row is
 *  built once and only shown, hidden and given its value. */
export function fillSection(e: Engine): { head: HTMLButtonElement; body: HTMLElement; refresh: () => void } {
  const h = head('Fill', 'cv-props-fill-head');
  const body = el('<div class="cv-props-adj cv-props-fill" hidden></div>');
  let id: ID | null = null, draft: FillContent | null = null, seen = '', frame = 0, rest = 0;
  const show = (): void => { if (frame) return; frame = requestAnimationFrame(() => { frame = 0; if (id && draft) e.previewFill(id, draft); }); };
  const commit = (): void => {
    window.clearTimeout(rest); rest = 0;
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    if (!id || !draft) return;
    seen = `${id}|${JSON.stringify(draft)}`;
    if (!e.setFillContent(id, structuredClone(draft))) e.previewFill(null);
  };
  const put = (patch: Partial<FillContent>): void => {
    if (!draft) return;
    draft = { ...draft, ...patch } as FillContent;
    show();
    window.clearTimeout(rest);
    rest = window.setTimeout(commit, 500);
  };
  body.addEventListener('change', () => { window.clearTimeout(rest); rest = window.setTimeout(commit, 0); });
  const color = colorRow('Color', (v) => put({ color: rgbOf(v) } as Partial<FillContent>));
  const preset = selectRow('Gradient', [['', 'Custom'], ...allGradients().map((p) => [p.id, p.label] as [string, string])], (v) => { if (v) { put({ stops: presetStops(e, v) } as Partial<FillContent>); sync(); } });
  const strip = new GradientStrip((m) => { put({ stops: stopsOf(m) } as Partial<FillContent>); preset.set(''); }, { label: 'Gradient' });
  const stripRow = el('<div class="cv-field cv-props-strip"><span>Stops</span></div>');
  stripRow.appendChild(strip.el);
  const style = selectRow('Style', GRADIENT_TYPES.map((t) => [t.id, t.label] as [string, string]), (v) => put({ style: v } as Partial<FillContent>));
  const angle = angleRow('Angle', -180, 180, (v) => put({ angle: v } as Partial<FillContent>));
  const scale = sliderRow('Scale (%)', 10, 150, 1, (v) => put({ scale: v / 100 } as Partial<FillContent>), { def: 100 });
  const reverse = checkRow('Reverse', (v) => put({ reverse: v } as Partial<FillContent>));
  const dither = checkRow('Dither', (v) => put({ dither: v } as Partial<FillContent>));
  const align = checkRow('Align with layer', (v) => put({ align: v } as Partial<FillContent>));
  const offX = numberRow('Offset X (%)', -1000, 1000, 1, (v) => { if (draft?.kind === 'gradient') put({ offset: { ...draft.offset, x: v / 100 } } as Partial<FillContent>); });
  const offY = numberRow('Offset Y (%)', -1000, 1000, 1, (v) => { if (draft?.kind === 'gradient') put({ offset: { ...draft.offset, y: v / 100 } } as Partial<FillContent>); });
  const pattern = selectRow('Pattern', [], (v) => put({ pattern: v } as Partial<FillContent>), undefined, patternThumb);
  const pAngle = angleRow('Angle', -180, 180, (v) => put({ angle: v } as Partial<FillContent>));
  const pScale = sliderRow('Scale (%)', 1, 1000, 1, (v) => put({ scale: v / 100 } as Partial<FillContent>), { def: 100 });
  const link = checkRow('Link with layer', (v) => put({ link: v } as Partial<FillContent>));
  const phaseX = numberRow('Offset X (px)', -100000, 100000, 1, (v) => { if (draft?.kind === 'pattern') put({ phase: { ...draft.phase, x: v } } as Partial<FillContent>); });
  const phaseY = numberRow('Offset Y (px)', -100000, 100000, 1, (v) => { if (draft?.kind === 'pattern') put({ phase: { ...draft.phase, y: v } } as Partial<FillContent>); });
  const snap = el<HTMLButtonElement>('<button class="cv-btn" type="button">Snap to Origin</button>');
  snap.addEventListener('click', () => { phaseX.set(0); phaseY.set(0); put({ phase: { x: 0, y: 0 } } as Partial<FillContent>); commit(); });
  const groups = { solid: [color.el], gradient: [preset.el, stripRow, style.el, angle.el, scale.el, reverse.el, dither.el, align.el, offX.el, offY.el], pattern: [pattern.el, pAngle.el, pScale.el, link.el, phaseX.el, phaseY.el, snap] };
  for (const list of Object.values(groups)) body.append(...list);
  const patternSel = pattern.el.querySelector('select') as HTMLSelectElement;
  function sync(): void {
    const c = draft;
    if (!c) return;
    for (const [k, list] of Object.entries(groups)) for (const n of list) setHidden(n, k !== c.kind);
    if (c.kind === 'solid') color.set(hex(c.color));
    if (c.kind === 'gradient') {
      strip.set(modelOf(c.stops)); style.set(c.style); angle.set(c.angle); scale.set(Math.round(c.scale * 100));
      reverse.set(c.reverse); dither.set(c.dither); align.set(c.align); offX.set(Math.round(c.offset.x * 100)); offY.set(Math.round(c.offset.y * 100));
    }
    if (c.kind === 'pattern') {
      const list = allPatterns().map((p) => [p.id, p.name] as [string, string]);
      if (!list.some(([pid]) => pid === c.pattern)) list.push([c.pattern, 'Missing pattern']);
      while (patternSel.options.length > list.length) patternSel.remove(patternSel.options.length - 1);
      list.forEach(([v, t], i) => { const o = patternSel.options[i] ?? patternSel.appendChild(document.createElement('option')); if (o.value !== v) o.value = v; if (o.textContent !== t) o.textContent = t; });
      pattern.set(c.pattern); pAngle.set(c.angle); pScale.set(Math.round(c.scale * 100)); link.set(c.link); phaseX.set(c.phase.x); phaseY.set(c.phase.y);
    }
  }
  h.addEventListener('click', () => { h.setAttribute('aria-expanded', String(h.getAttribute('aria-expanded') !== 'true')); refresh(); });
  function refresh(): void {
    const a = e.activeLayer, fc = a?.fillContent ?? null;
    if (id && (!a || a.id !== id) && rest) commit();
    setHidden(h, !fc);
    if (fc) setText(h.querySelector('span'), fc.kind === 'solid' ? 'Solid Color' : fc.kind === 'gradient' ? 'Gradient Fill' : 'Pattern Fill');
    setHidden(body, !fc || h.getAttribute('aria-expanded') !== 'true');
    if (!fc || !a || rest) return;
    const key = `${a.id}|${JSON.stringify(fc)}`;
    if (key === seen && id === a.id) return;
    id = a.id; seen = key; draft = structuredClone(fc);
    sync();
  }
  return { head: h, body, refresh };
}
