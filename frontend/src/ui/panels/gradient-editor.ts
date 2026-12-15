import type { Engine } from '../../engine';
import { allGradients, colorAt, customGradients, gradientsFromJson, noiseStops, presetById, sampleStops, setCustomGradients, type GradientPreset, type GradientStop, type OpacityStop } from '../../engine/gradients';
import { Dialog } from '../dialogs';
import { el } from '../dom';
import { toast } from '../toast';
import { selectRow, sliderRow, type Row } from './controls';
import { GradientStrip } from './gradient-strip';

const KEY = 'formvis.gradients', BW = 560;

/** Loads saved gradients into the registry; safe when storage is unavailable. */
export function loadSavedGradients(): void {
  let raw: unknown = [];
  try { raw = JSON.parse(localStorage.getItem(KEY) ?? '[]'); } catch { raw = []; }
  setCustomGradients(gradientsFromJson(raw));
}

/** The Gradient Editor: start from any preset; a Solid gradient is edited in the shared gradient editor (issue #59:
 *  colour stops below the bar, opacity stops above it, midpoints between, the chosen stop's Color, Opacity and
 *  Location); a Noise gradient has Roughness and Randomize. New saves it by name; OK makes it the Gradient tool's
 *  gradient. Every row keeps its place; rows that do not apply are disabled. */
export class GradientEditor extends Dialog {
  private stops: GradientStop[] = [];
  private ops: OpacityStop[] = [{ at: 0, alpha: 1 }, { at: 1, alpha: 1 }];
  private kind: 'solid' | 'noise' = 'solid';
  private seed = 1;
  private rough = 50;
  private smooth = 0;
  private presetId = '';
  private readonly strip: GradientStrip;
  private readonly presetRow: Row<string>;
  private readonly typeRow: Row<string>;
  private readonly roughR: Row<number>;
  private readonly smoothR: Row<number>;
  private readonly renameBtn = el('<button class="cv-btn" type="button">Rename</button>') as HTMLButtonElement;
  private readonly dropBtn = el('<button class="cv-btn" type="button">Delete Preset</button>') as HTMLButtonElement;
  private readonly randomize = el('<button class="cv-btn" type="button">Randomize</button>') as HTMLButtonElement;
  private readonly nameInput = el('<input class="cv-input" type="text" maxlength="60" placeholder="Name">') as HTMLInputElement;

  constructor(private readonly engine: Engine) {
    super('Gradient Editor', BW + 48);
    this.strip = new GradientStrip((m) => {
      this.stops = m.stops.map((s) => ({ at: s.at, color: { ...s.color }, alpha: 1, ...(s.mid !== undefined ? { mid: s.mid } : {}) }));
      this.ops = m.ops.map((s) => ({ ...s }));
    });
    this.presetRow = selectRow('Preset', [], (id) => this.startFrom(id));
    this.typeRow = selectRow('Type', [['solid', 'Solid'], ['noise', 'Noise']], (v) => { this.kind = v as 'solid' | 'noise'; if (this.kind === 'noise') this.stops = noiseStops(this.seed, this.rough); this.sync(); });
    this.roughR = sliderRow('Roughness (%)', 0, 100, 1, (v) => { this.rough = v; this.stops = noiseStops(this.seed, this.rough); this.paint(); });
    this.smoothR = sliderRow('Smoothness (%)', 0, 100, 1, (v) => { this.smooth = v; this.paint(); });
    this.renameBtn.addEventListener('click', () => this.renamePreset());
    this.dropBtn.addEventListener('click', () => this.deletePreset());
    this.randomize.addEventListener('click', () => { this.seed = (Math.random() * 0xffffffff) >>> 0; this.stops = noiseStops(this.seed, this.rough); this.paint(); });
    const save = el('<button class="cv-btn" type="button">New</button>') as HTMLButtonElement;
    save.addEventListener('click', () => this.saveAs());
    const actions = el('<div class="cv-field"><span></span><div class="cv-row-actions"></div></div>');
    (actions.lastElementChild as HTMLElement).append(this.randomize);
    const saving = el('<div class="cv-field"><span></span><div class="cv-row-actions"></div></div>');
    (saving.lastElementChild as HTMLElement).append(this.nameInput, save);
    const managing = el('<div class="cv-field"><span></span><div class="cv-row-actions"></div></div>');
    (managing.lastElementChild as HTMLElement).append(this.renameBtn, this.dropBtn);
    this.body.append(this.presetRow.el, this.typeRow.el, this.strip.el, this.smoothR.el, this.roughR.el, actions, saving, managing);
    this.button('Cancel', 'ghost', () => this.close());
    this.button('OK', 'primary', () => this.apply());
  }

  /** The strip shows the working stops; a Noise gradient's are shown but not edited there. */
  private paint(): void {
    const black = { r: 0, g: 0, b: 0 };
    this.strip.set({ stops: this.stops.map((s) => ({ at: s.at, color: typeof s.color === 'object' ? { ...s.color } : black, ...(s.mid !== undefined ? { mid: s.mid } : {}) })), ops: this.kind === 'solid' ? this.ops : [{ at: 0, alpha: 1 }, { at: 1, alpha: 1 }] }, this.kind === 'solid' ? this.smooth / 100 : 0);
  }

  show(): void {
    if (this.isOpen) return;
    loadSavedGradients();
    this.fillPresets();
    this.startFrom(this.engine.gradientSettings.style);
    this.open();
  }

  private fillPresets(): void {
    const sel = this.presetRow.el.querySelector('select') as HTMLSelectElement, want = allGradients().map((p) => [p.id, p.label] as const);
    while (sel.options.length > want.length) sel.remove(sel.options.length - 1);
    want.forEach(([v, t], i) => { const o = sel.options[i] ?? sel.appendChild(document.createElement('option')); if (o.value !== v) o.value = v; if (o.textContent !== t) o.textContent = t; });
  }

  private startFrom(id: string): void {
    const p = presetById(id), e = this.engine;
    const rgb = (c: GradientStop['color']): { r: number; g: number; b: number } => (c === 'fg' ? { ...e.fg } : c === 'bg' ? { ...e.bg } : { ...c });
    this.stops = p.stops.map((s) => ({ at: s.at, color: rgb(s.color), alpha: s.alpha, ...(s.mid !== undefined ? { mid: s.mid } : {}) })).sort((a, b) => a.at - b.at);
    // A preset without separate opacity stops gets them from its stops' opacities (one pair when they are all alike).
    this.ops = p.opacityStops?.length ? p.opacityStops.map((s) => ({ ...s })).sort((a, b) => a.at - b.at)
      : p.stops.every((s) => s.alpha === p.stops[0].alpha) ? [{ at: 0, alpha: p.stops[0].alpha }, { at: 1, alpha: p.stops[0].alpha }]
        : p.stops.map((s) => ({ at: s.at, alpha: s.alpha, ...(s.mid !== undefined ? { mid: s.mid } : {}) })).sort((a, b) => a.at - b.at);
    this.kind = 'solid';
    this.smooth = Math.round((p.smooth ?? 0) * 100);
    this.presetId = p.id;
    this.presetRow.set(p.id);
    this.sync();
  }

  private sync(): void {
    const solid = this.kind === 'solid';
    this.typeRow.set(this.kind);
    const off = (row: HTMLElement, disabled: boolean): void => { row.classList.toggle('is-off', disabled); for (const i of row.querySelectorAll('input, button')) (i as HTMLInputElement).disabled = disabled; };
    off(this.strip.el, !solid); off(this.roughR.el, solid); off(this.smoothR.el, !solid);
    const mine = customGradients.some((q) => q.id === this.presetId && q.id !== 'edited');
    this.renameBtn.disabled = !mine; this.dropBtn.disabled = !mine;
    this.smoothR.set(this.smooth);
    this.randomize.disabled = solid;
    this.roughR.set(this.rough);
    this.paint();
  }

  private asPreset(): GradientPreset {
    return { id: '', label: '', stops: this.stops, ...(this.kind === 'solid' && this.ops.length ? { opacityStops: this.ops } : {}), ...(this.kind === 'solid' && this.smooth > 0 ? { smooth: this.smooth / 100 } : {}) };
  }

  private edited(id: string, label: string): GradientPreset {
    const cols = this.stops.map((s) => ({ ...s, color: typeof s.color === 'object' ? { ...s.color } : s.color })).sort((a, b) => a.at - b.at);
    if (this.kind !== 'solid') return { id, label, stops: cols };
    const black = { r: 0, g: 0, b: 0 }, dense = sampleStops(this.asPreset(), black, black);
    // A lone colour stop is kept as two alike, so the saved list reads back; each stop's alpha is the opacity there.
    if (cols.length === 1) cols.push({ ...cols[0], at: cols[0].at < 1 ? 1 : 0 });
    for (const s of cols) s.alpha = colorAt(dense, s.at)[3] / 255;
    cols.sort((a, b) => a.at - b.at);
    return { id, label, stops: cols, opacityStops: this.ops.map((s) => ({ ...s })).sort((a, b) => a.at - b.at), ...(this.smooth > 0 ? { smooth: this.smooth / 100 } : {}) };
  }

  private renamePreset(): void {
    const name = this.nameInput.value.trim(), cur = customGradients.find((p) => p.id === this.presetId);
    if (!cur) return;
    if (!name) { toast('Type the new name first.'); this.nameInput.focus(); return; }
    if (customGradients.some((p) => p.id !== cur.id && p.label.toLowerCase() === name.toLowerCase())) { toast(`A gradient called "${name}" exists.`); return; }
    this.store(customGradients.map((p) => (p.id === cur.id ? { ...p, label: name.slice(0, 60) } : p)));
    this.nameInput.value = '';
    this.fillPresets();
    this.presetRow.set(cur.id);
    toast(`Renamed the gradient to "${name}".`);
  }

  private deletePreset(): void {
    const cur = customGradients.find((p) => p.id === this.presetId && p.id !== 'edited');
    if (!cur) return;
    this.store(customGradients.filter((p) => p.id !== cur.id));
    this.fillPresets();
    this.startFrom(allGradients()[0].id);
    toast(`Deleted the gradient "${cur.label}".`);
  }

  private store(list: GradientPreset[]): void {
    setCustomGradients(list);
    try { localStorage.setItem(KEY, JSON.stringify(list.filter((p) => p.id !== 'edited'))); } catch { toast('Gradients cannot be saved in this browser.', 'error'); }
  }

  private saveAs(): void {
    const name = this.nameInput.value.trim();
    if (!name) { toast('Name the gradient first.'); this.nameInput.focus(); return; }
    const existing = customGradients.find((p) => p.label.toLowerCase() === name.toLowerCase()), g = this.edited(existing?.id ?? `user-${Date.now().toString(36)}`, name);
    this.store(existing ? customGradients.map((p) => (p.id === existing.id ? g : p)) : [...customGradients, g]);
    this.nameInput.value = '';
    this.fillPresets();
    this.presetRow.set(g.id);
    this.presetId = g.id;
    this.sync();
    toast(`Saved the gradient "${name}".`);
  }

  private apply(): void {
    const g = this.edited('edited', 'Edited gradient');
    this.store([...customGradients.filter((p) => p.id !== 'edited'), g]);
    this.close();
    this.engine.gradientSettings.style = g.id;
    this.engine.renderGradient();
    this.engine.emit('options', null);
  }
}
