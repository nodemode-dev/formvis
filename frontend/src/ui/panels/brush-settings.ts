import { allPatterns, type Engine } from '../../engine';
import { allBrushPresets, brushGroupOf, defaultShape, mergeShape, type BrushPreset, type BrushShape } from '../../engine/brush-dynamics';
import { airbrushState, smoothingState } from '../../extensions/tools/brush';
import { drawBrushStroke, drawBrushTip, previewOfEngine } from '../brush-stroke-preview';
import { Dialog } from '../dialogs';
import { el, q, setChecked, setClass, setHidden, setText } from '../dom';
import { t, tn } from '../i18n';
import { icon } from '../icons';
import { recalled, remembered } from '../prefs';
import { checkRow, selectRow, sliderRow } from './controls';
import { patternThumb } from './thumbs';
import { NewBrushPresetDialog } from './new-brush-preset-dialog';
import { pressureCurveRow } from './pressure-curve';

type Row = { el: HTMLElement; sync: () => void };

const CONTROLS: ReadonlyArray<readonly [string, string]> = [['off', 'Off'], ['pressure', 'Pen Pressure'], ['fade', 'Fade'], ['tilt', 'Pen Tilt'], ['rotation', 'Rotation'], ['wheel', 'Stylus Wheel']];

/** Window > Brush Settings (F5), the panel for the Brush's tip and its dynamics: Brush Tip Shape, Shape
 *  Dynamics, Scattering, Texture, Dual Brush, Color Dynamics, Transfer, Noise and Wet Edges. It edits the engine's brush shape live, so the next stroke uses it;
 *  each change replaces the shape, so a stroke already under way keeps what it started with. Reset puts every setting
 *  back to the plain round brush. Laid out in two columns (2.11.1, issue 51): the sections on the left, each with its
 *  switch and its lock, the chosen section's settings on the right, the presets on Brushes and on Brush Tip Shape, and
 *  the stroke preview along the foot. Every page is built once; choosing a section only shows it. */
export class BrushSettingsDialog extends Dialog {
  private readonly rows: Row[] = [];
  private saveShape: () => void = () => undefined;
  private newPreset: NewBrushPresetDialog | null = null;
  private redraw: () => void = () => undefined;
  private choose: (id: string) => void = () => undefined;
  private readonly grids: Array<() => void> = [];

  constructor(private readonly engine: Engine) {
    super('Brush Settings', 780);
    this.scrim.classList.add('cv-scrim-brushset');
    const s = (): BrushShape => this.engine.brushShape;
    // The shape last set stays across reloads: it is put back here, when the app builds, so the first stroke uses it.
    const kept = recalled('Brush Settings', 'shape');
    if (typeof kept === 'string') {
      try {
        const got = JSON.parse(kept) as Record<string, unknown>, base = defaultShape() as unknown as Record<string, unknown>, out: Record<string, unknown> = { ...base };
        for (const [k, v] of Object.entries(got)) {
          if (!(k in base) || typeof v !== typeof base[k]) continue;
          out[k] = v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' ? { ...(base[k] as object), ...(v as object) } : v;
        }
        this.engine.brushShape = out as unknown as BrushShape;
      } catch { /* the plain round brush stands */ }
    }
    const save = (): void => { const text = JSON.stringify(this.engine.brushShape); if (text.length <= 3500) remembered('Brush Settings', 'shape', text); };
    this.saveShape = save;
    const put = (patch: Partial<BrushShape>): void => { this.engine.brushShape = { ...s(), ...patch }; save(); };
    // The frame: the section list, the pages (one shows at a time, in a box of fixed height so a change of section never
    // moves the dialog), and the stroke preview along the foot.
    const shell = el(`<div class="cv-bs"><nav class="cv-bs-nav" aria-label="${t('Brush Settings')}"></nav><div class="cv-bs-pages"></div><div class="cv-bs-foot"></div></div>`);
    const nav = q(shell, '.cv-bs-nav'), pages = q(shell, '.cv-bs-pages');
    this.body.append(shell);
    let page: HTMLElement = pages;
    const slide = (label: string, min: number, max: number, step: number, read: () => number, write: (v: number) => void, limits: Parameters<typeof sliderRow>[5] = {}): void => {
      const r = sliderRow(label, min, max, step, write, limits);
      page.append(r.el);
      this.rows.push({ el: r.el, sync: () => r.set(read()) });
    };
    const pick = (label: string, opts: ReadonlyArray<readonly [string, string]>, read: () => string, write: (v: string) => void): void => {
      const r = selectRow(label, opts, write);
      page.append(r.el);
      this.rows.push({ el: r.el, sync: () => r.set(read()) });
    };
    const check = (label: string, read: () => boolean, write: (v: boolean) => void): void => {
      const r = checkRow(label, write);
      page.append(r.el);
      this.rows.push({ el: r.el, sync: () => r.set(read()) });
    };
    // A section: its row on the left (a switch when it has one, its name, a lock when it has one) and its page on the
    // right. A locked section keeps its values when a preset is chosen or Reset is pressed; a section switched off keeps
    // its values and leaves the stroke alone.
    type Switch = { get: () => boolean; set: (v: boolean) => void };
    const items = new Map<string, { item: HTMLElement; page: HTMLElement }>();
    const heading = (label: string, id: string, sec?: string, sw?: Switch, note?: string): void => {
      const item = el(`<div class="cv-bs-item" data-sec="${id}"><span class="cv-bs-box"></span><button class="cv-bs-name" type="button"></button><span class="cv-bs-lockbox"></span></div>`);
      const name = q<HTMLButtonElement>(item, '.cv-bs-name'), shown = t(label);
      setText(name, shown);
      item.addEventListener('click', (e) => { if (!(e.target as Element).closest('input, .cv-bs-lock')) this.choose(id); });   // the whole row, not its switch or lock
      const pg = el(`<section class="cv-bs-page" data-page="${id}" hidden><h3 class="cv-bs-title"></h3></section>`);
      setText(q(pg, '.cv-bs-title'), shown);
      pg.setAttribute('aria-label', shown);
      if (note) { const n = el('<p class="cv-note cv-bs-note"></p>'); setText(n, t(note)); pg.append(n); }
      if (sw) {
        const box = el<HTMLInputElement>('<input type="checkbox">');
        box.setAttribute('aria-label', `${shown}: ${t('on')}`);
        box.addEventListener('change', () => { sw.set(box.checked); setClass(pg, 'is-off', !box.checked); });
        q(item, '.cv-bs-box').append(box);
        this.rows.push({ el: item, sync: () => { const on = sw.get(); setChecked(box, on); setClass(pg, 'is-off', !on); } });
      }
      if (sec) {
        const lock = el<HTMLButtonElement>(`<button class="cv-bs-lock" type="button" aria-pressed="false"><span class="cv-bs-lk-on">${icon('lock', 13)}</span><span class="cv-bs-lk-off">${icon('unlock', 13)}</span></button>`);
        const tip = `${t('Lock')} ${shown}: ${t('keep its settings when a preset is chosen or Reset is pressed')}`;
        lock.title = tip; lock.setAttribute('aria-label', tip);
        const held = (): boolean => (s().locks ?? []).includes(sec);
        const show = (): void => { const on = held(); if (lock.getAttribute('aria-pressed') !== String(on)) lock.setAttribute('aria-pressed', String(on)); };
        lock.addEventListener('click', () => { put({ locks: [...(s().locks ?? []).filter((x) => x !== sec), ...(held() ? [] : [sec])] }); show(); });
        q(item, '.cv-bs-lockbox').append(lock);
        this.rows.push({ el: item, sync: show });
      }
      nav.append(item);
      pages.append(pg);
      items.set(id, { item, page: pg });
      page = pg;
    };
    this.choose = (id: string): void => {
      if (!items.has(id)) id = 'tip';
      for (const [k, v] of items) {
        setClass(v.item, 'is-active', k === id);
        setHidden(v.page, k !== id);
        const n = v.item.querySelector('.cv-bs-name') ?? v.item;
        if (n.getAttribute('aria-current') !== String(k === id)) n.setAttribute('aria-current', String(k === id));
      }
      remembered('Brush Settings', 'section', id);
    };
    // The presets, by folder, each a tile with its tip, name and size; a click puts that preset on the brush. Built once
    // and again only when the list of presets changes; a folder opens and closes in place.
    const presets = (host: HTMLElement, tall: boolean): void => {
      const box = el(`<div class="cv-bs-presets${tall ? ' is-tall' : ''}"></div>`);
      host.append(box);
      const tiles = new Map<string, { tile: HTMLElement; tip: HTMLCanvasElement; p: BrushPreset }>(), shut = new Set<string>();
      let key = '', inked = '';
      const build = (list: BrushPreset[]): void => {
        tiles.clear();
        const groups = new Map<string, BrushPreset[]>();
        for (const p of list) { const g = brushGroupOf(p); groups.set(g, [...(groups.get(g) ?? []), p]); }
        const out: HTMLElement[] = [];
        for (const [g, members] of groups) {
          const head = el<HTMLButtonElement>(`<button class="cv-bs-folder" type="button" aria-expanded="true">${icon('chevronDown', 12)}${icon('folder', 14)}<span class="cv-bs-fname"></span><em></em></button>`);
          setText(q(head, '.cv-bs-fname'), g);
          setText(q(head, 'em'), tn(members.length, '{n} preset', '{n} presets'));
          const grid = el('<div class="cv-bs-grid"></div>');
          for (const p of members) {
            const tile = el<HTMLButtonElement>('<button class="cv-bs-tile" type="button"><canvas width="176" height="88"></canvas><span class="cv-bs-tname"></span><span class="cv-bs-tsize"></span></button>');
            setText(q(tile, '.cv-bs-tname'), p.name);
            setText(q(tile, '.cv-bs-tsize'), `${p.diameter} px`);
            tile.title = `${p.name} · ${p.diameter} px`;
            tile.setAttribute('aria-label', p.name);
            tile.addEventListener('click', () => { this.engine.applyBrushPreset(p); this.engine.emit('options', null); this.saveShape(); this.sync(); });
            tiles.set(p.id, { tile, tip: q<HTMLCanvasElement>(tile, 'canvas'), p });
            grid.append(tile);
          }
          const open = !shut.has(g);
          head.setAttribute('aria-expanded', String(open));
          setHidden(grid, !open);
          head.addEventListener('click', () => { const now = !shut.has(g); if (now) shut.add(g); else shut.delete(g); head.setAttribute('aria-expanded', String(!now)); setHidden(grid, now); });
          out.push(head, grid);
        }
        box.replaceChildren(...out);
      };
      this.grids.push(() => {
        const list = allBrushPresets(), k = list.map((p) => `${p.id}:${brushGroupOf(p)}:${p.name}:${p.diameter}`).join('|');
        const ink = getComputedStyle(box).color, fresh = k !== key || ink !== inked;   // the tips are drawn again only for a new list or a new theme
        if (k !== key) { key = k; build(list); }
        inked = ink;
        for (const [id, v] of tiles) {
          const on = id === this.engine.brushPresetId;
          setClass(v.tile, 'is-on', on);
          if (on !== (v.tile.getAttribute('aria-pressed') === 'true')) v.tile.setAttribute('aria-pressed', String(on));
          if (fresh) drawBrushTip(v.tip, v.p);
        }
      });
    };

    // A stroke drawn with the brush as it is set, redrawn in place after any change in the dialog; its canvas follows
    // the strip's width at the screen's pixel density.
    const live = el<HTMLCanvasElement>('<canvas class="cv-brush-live" width="640" height="72" aria-label="Brush preview"></canvas>');
    q(shell, '.cv-bs-foot').append(live);
    let queued = 0;
    this.redraw = (): void => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        const dpr = window.devicePixelRatio || 1, w = Math.round(live.clientWidth * dpr), h = Math.round(live.clientHeight * dpr);
        if (w > 0 && h > 0 && (live.width !== w || live.height !== h)) { live.width = w; live.height = h; }
        drawBrushStroke(live, previewOfEngine(this.engine));
      });
    };
    this.body.addEventListener('input', this.redraw);
    this.body.addEventListener('change', this.redraw);
    this.body.addEventListener('click', this.redraw);

    // Brushes: every preset, by folder.
    const brushes = el(`<button class="cv-bs-brushes" type="button" data-sec="brushes">${icon('brush', 15)}<span class="cv-bs-bname"></span></button>`);
    setText(q(brushes, '.cv-bs-bname'), t('Brushes'));
    brushes.addEventListener('click', () => this.choose('brushes'));
    nav.append(brushes);
    const allPage = el('<section class="cv-bs-page" data-page="brushes" hidden><h3 class="cv-bs-title"></h3></section>');
    setText(q(allPage, '.cv-bs-title'), t('Brushes'));
    allPage.setAttribute('aria-label', t('Brushes'));
    pages.append(allPage);
    items.set('brushes', { item: brushes, page: allPage });
    presets(allPage, true);

    heading('Brush Tip Shape', 'tip', 'tip');
    presets(page, false);
    slide('Size (px)', 1, 5000, 1, () => this.engine.brush.diameter, (v) => this.engine.setBrush({ diameter: v }), { log: true });
    slide('Hardness (%)', 0, 100, 1, () => Math.round(this.engine.brush.hardness * 100), (v) => this.engine.setBrush({ hardness: v / 100 }));
    const flips = el('<div class="cv-field cv-bs-pair"><span></span><div class="cv-bs-flips"></div></div>');
    setText(q(flips, 'span'), 'Flip');
    page.append(flips);
    for (const [label, key] of [['Flip X', 'flipX'], ['Flip Y', 'flipY']] as const) {
      const lab = el<HTMLLabelElement>('<label class="cv-bs-flip"><input type="checkbox"><span></span></label>'), box = q<HTMLInputElement>(lab, 'input');
      setText(q(lab, 'span'), t(label));
      box.addEventListener('change', () => put({ [key]: box.checked }));
      q(flips, '.cv-bs-flips').append(lab);
      this.rows.push({ el: lab, sync: () => setChecked(box, !!s()[key]) });
    }
    slide('Angle (\u00b0)', -180, 180, 1, () => s().angle, (v) => put({ angle: v }));
    slide('Roundness (%)', 1, 100, 1, () => s().roundness, (v) => put({ roundness: v }));
    // Spacing: its switch beside its slider; off, the tip paints at its own spacing and the slider rests dimmed.
    const gap = el('<div class="cv-bs-switched"><input type="checkbox"></div>'), gapBox = q<HTMLInputElement>(gap, 'input');
    gapBox.setAttribute('aria-label', `${t('Spacing')}: ${t('on')}`);
    gapBox.addEventListener('change', () => { put({ spacing: gapBox.checked ? 25 : null }); setClass(gap, 'is-off', !gapBox.checked); this.sync(); });
    page.append(gap);
    page = gap;
    slide('Spacing (% of diameter)', 1, 1000, 1, () => s().spacing ?? 25, (v) => { put({ spacing: v }); setChecked(gapBox, true); setClass(gap, 'is-off', false); });
    page = q<HTMLElement>(pages, '[data-page="tip"]');
    this.rows.push({ el: gap, sync: () => { const on = s().spacing !== null; setChecked(gapBox, on); setClass(gap, 'is-off', !on); } });

    // Shape Dynamics and Scattering have no switch in the shape itself: off keeps their values aside (BrushShape.off).
    const part = (sec: string): Switch => ({ get: () => !(s().off ?? []).includes(sec), set: (v) => put({ off: [...(s().off ?? []).filter((x) => x !== sec), ...(v ? [] : [sec])] }) });
    heading('Shape Dynamics', 'shapeDynamics', 'shapeDynamics', part('shapeDynamics'));
    slide('Size Jitter (%)', 0, 100, 1, () => s().sizeJitter, (v) => put({ sizeJitter: v }));
    pick('Size Control', [['off', 'Off'], ['pressure', 'Pen Pressure'], ['fade', 'Fade'], ['tilt', 'Pen Tilt'], ['rotation', 'Rotation'], ['wheel', 'Stylus Wheel']], () => s().sizeControl ?? 'off', (v) => put({ sizeControl: v as NonNullable<BrushShape['sizeControl']> }));
    slide('Minimum Diameter (%)', 0, 100, 1, () => s().minDiameter ?? 0, (v) => put({ minDiameter: v }));
    slide('Tilt Scale (%)', 0, 400, 1, () => s().tiltScale ?? 100, (v) => put({ tiltScale: v }));
    check('Flip X Jitter', () => !!s().flipXJitter, (v) => put({ flipXJitter: v }));
    check('Flip Y Jitter', () => !!s().flipYJitter, (v) => put({ flipYJitter: v }));
    check('Brush Projection (turn and flatten the tip with the pen tilt)', () => !!s().projection, (v) => put({ projection: v }));
    slide('Angle Jitter (%)', 0, 100, 1, () => s().angleJitter, (v) => put({ angleJitter: v }));
    pick('Angle Control', [['off', 'Off'], ['fade', 'Fade'], ['direction', 'Direction'], ['initial', 'Initial Direction'], ['tilt', 'Pen Tilt'], ['rotation', 'Rotation'], ['wheel', 'Stylus Wheel']], () => s().angleControl, (v) => put({ angleControl: v as BrushShape['angleControl'] }));
    slide('Roundness Jitter (%)', 0, 100, 1, () => s().roundnessJitter, (v) => put({ roundnessJitter: v }));
    pick('Roundness Control', [['off', 'Off'], ['fade', 'Fade'], ['tilt', 'Pen Tilt'], ['rotation', 'Rotation'], ['wheel', 'Stylus Wheel']], () => s().roundnessControl, (v) => put({ roundnessControl: v as BrushShape['roundnessControl'] }));
    slide('Minimum Roundness (%)', 1, 100, 1, () => s().minRoundness, (v) => put({ minRoundness: v }));

    heading('Scattering', 'scattering', 'scattering', part('scattering'));
    slide('Scatter (%)', 0, 1000, 1, () => s().scatter, (v) => put({ scatter: v }));
    pick('Scatter Control', [['off', 'Off'], ['pressure', 'Pen Pressure'], ['fade', 'Fade'], ['wheel', 'Stylus Wheel']], () => s().scatterControl ?? 'off', (v) => put({ scatterControl: v as 'off' | 'pressure' | 'fade' | 'wheel' }));
    check('Both Axes', () => s().bothAxes, (v) => put({ bothAxes: v }));
    slide('Count', 1, 16, 1, () => s().count, (v) => put({ count: v }));
    slide('Count Jitter (%)', 0, 100, 1, () => s().countJitter, (v) => put({ countJitter: v }));

    heading('Texture', 'texture', 'texture', { get: () => s().texture.on, set: (v) => put({ texture: { ...s().texture, on: v, pattern: s().texture.pattern || allPatterns()[0]?.id || '' } }) });
    check('Protect Texture (keep it when a preset is chosen)', () => !!s().protectTexture, (v) => put({ protectTexture: v }));
    const patternRow = selectRow('Pattern', allPatterns().map((p) => [p.id, p.name] as const), (v) => put({ texture: { ...s().texture, pattern: v } }), undefined, patternThumb);
    page.append(patternRow.el);
    this.rows.push({ el: patternRow.el, sync: () => {
      const list = allPatterns(), sel = patternRow.el.querySelector('select') as HTMLSelectElement;
      while (sel.options.length > list.length) sel.remove(sel.options.length - 1);
      list.forEach((pt, i) => { const o = sel.options[i] ?? sel.appendChild(document.createElement('option')); if (o.value !== pt.id) o.value = pt.id; if (o.textContent !== pt.name) o.textContent = pt.name; });
      patternRow.set(s().texture.pattern || list[0]?.id || '');
    } });
    slide('Scale (%)', 1, 1000, 1, () => s().texture.scale, (v) => put({ texture: { ...s().texture, scale: v } }));
    slide('Depth (%)', 0, 100, 1, () => s().texture.depth, (v) => put({ texture: { ...s().texture, depth: v } }));
    slide('Brightness', -100, 100, 1, () => s().texture.brightness ?? 0, (v) => put({ texture: { ...s().texture, brightness: v } }));
    slide('Contrast', -100, 100, 1, () => s().texture.contrast ?? 0, (v) => put({ texture: { ...s().texture, contrast: v } }));
    check('Invert Texture', () => !!s().texture.invert, (v) => put({ texture: { ...s().texture, invert: v } }));
    pick('Mode', [['multiply', 'Multiply (cut by the dark)'], ['subtract', 'Subtract'], ['darken', 'Darken'], ['height', 'Height (lift the light)']], () => s().texture.mode ?? 'multiply', (v) => put({ texture: { ...s().texture, mode: (['subtract', 'darken', 'height'].includes(v) ? v : 'multiply') as NonNullable<BrushShape['texture']['mode']> } }));
    check('Texture Each Tip (every dab takes its own place in the pattern)', () => !!s().texture.eachTip, (v) => put({ texture: { ...s().texture, eachTip: v } }));
    slide('Depth Jitter (%)', 0, 100, 1, () => s().texture.depthJitter ?? 0, (v) => put({ texture: { ...s().texture, depthJitter: v } }));
    pick('Depth Control', [['off', 'Off'], ['pressure', 'Pen Pressure'], ['fade', 'Fade'], ['wheel', 'Stylus Wheel']], () => s().texture.depthControl ?? 'off', (v) => put({ texture: { ...s().texture, depthControl: (['pressure', 'fade', 'wheel'].includes(v) ? v : 'off') as NonNullable<BrushShape['texture']['depthControl']> } }));
    slide('Minimum Depth (%)', 0, 100, 1, () => s().texture.minDepth ?? 0, (v) => put({ texture: { ...s().texture, minDepth: v } }));

    const du = (): BrushShape['dual'] => s().dual, putDual = (patch: Partial<BrushShape['dual']>): void => put({ dual: { ...du(), ...patch } });
    heading('Dual Brush', 'dual', 'dual', { get: () => du().on, set: (v) => putDual({ on: v }) });
    pick('Dual Mode', [['multiply', 'Multiply (keep where marks fall)'], ['subtract', 'Subtract (cut where marks fall)']], () => du().mode ?? 'multiply', (v) => putDual({ mode: v === 'subtract' ? 'subtract' : 'multiply' }));
    pick('Dual Tip', [['round', 'Round'], ['main', 'Same as main tip']], () => du().source ?? 'round', (v) => putDual({ source: v === 'main' ? 'main' : 'round' }));
    slide('Size (px)', 1, 1000, 1, () => du().diameter, (v) => putDual({ diameter: v }));
    slide('Hardness (%)', 0, 100, 1, () => Math.round((du().hardness ?? 1) * 100), (v) => putDual({ hardness: v / 100 }));
    slide('Angle (°)', -180, 180, 1, () => du().angle ?? 0, (v) => putDual({ angle: v }));
    slide('Roundness (%)', 1, 100, 1, () => du().roundness ?? 100, (v) => putDual({ roundness: v }));
    check('Flip X', () => !!du().flipX, (v) => putDual({ flipX: v }));
    check('Flip Y', () => !!du().flipY, (v) => putDual({ flipY: v }));
    check('Own Spacing', () => !!du().spacing, (v) => putDual({ spacing: v ? 50 : null }));
    slide('Spacing (% of dual size)', 1, 1000, 1, () => du().spacing ?? 50, (v) => putDual({ spacing: v }));
    slide('Scatter (%)', 0, 1000, 1, () => du().scatter, (v) => putDual({ scatter: v }));
    slide('Count', 1, 16, 1, () => du().count, (v) => putDual({ count: v }));

    // Color Dynamics, Transfer, Noise and Wet Edges (1.50.1, the owner's list), in the usual order; a shape saved
    // before them reads their defaults.
    const cd = (): BrushShape['color'] => s().color ?? defaultShape().color, tr = (): BrushShape['transfer'] => s().transfer ?? defaultShape().transfer;
    heading('Color Dynamics', 'color', 'color', { get: () => cd().on, set: (v) => put({ color: { ...cd(), on: v } }) });
    check('Apply Per Tip (off: one color for the stroke)', () => cd().perTip !== false, (v) => put({ color: { ...cd(), perTip: v } }));
    slide('Foreground/Background Jitter (%)', 0, 100, 1, () => cd().fgBg, (v) => put({ color: { ...cd(), fgBg: v } }));
    pick('Foreground/Background Control', [['off', 'Off'], ['pressure', 'Pen Pressure'], ['fade', 'Fade'], ['wheel', 'Stylus Wheel']], () => cd().fgBgControl ?? 'off', (v) => put({ color: { ...cd(), fgBgControl: v === 'pressure' || v === 'fade' || v === 'wheel' ? v : 'off' } }));
    slide('Hue Jitter (%)', 0, 100, 1, () => cd().hue, (v) => put({ color: { ...cd(), hue: v } }));
    slide('Saturation Jitter (%)', 0, 100, 1, () => cd().saturation, (v) => put({ color: { ...cd(), saturation: v } }));
    slide('Brightness Jitter (%)', 0, 100, 1, () => cd().brightness, (v) => put({ color: { ...cd(), brightness: v } }));
    slide('Purity (%)', -100, 100, 1, () => cd().purity ?? 0, (v) => put({ color: { ...cd(), purity: v } }));

    heading('Transfer', 'transfer', 'transfer', { get: () => tr().on, set: (v) => put({ transfer: { ...tr(), on: v } }) });
    slide('Opacity Jitter (%)', 0, 100, 1, () => tr().opacity, (v) => put({ transfer: { ...tr(), opacity: v } }));
    slide('Flow Jitter (%)', 0, 100, 1, () => tr().flow, (v) => put({ transfer: { ...tr(), flow: v } }));
    pick('Control', CONTROLS, () => tr().control, (v) => put({ transfer: { ...tr(), control: (CONTROLS.some((c) => c[0] === v) ? v : 'off') as BrushShape['transfer']['control'] } }));
    slide('Wetness Jitter (%, Mixer Brush)', 0, 100, 1, () => tr().wetJitter ?? 0, (v) => put({ transfer: { ...tr(), wetJitter: v } }));
    pick('Wetness Control', CONTROLS, () => tr().wetControl ?? 'off', (v) => put({ transfer: { ...tr(), wetControl: (CONTROLS.some((c) => c[0] === v) ? v : 'off') as NonNullable<BrushShape['transfer']['wetControl']> } }));
    slide('Mix Jitter (%, Mixer Brush)', 0, 100, 1, () => tr().mixJitter ?? 0, (v) => put({ transfer: { ...tr(), mixJitter: v } }));
    pick('Mix Control', CONTROLS, () => tr().mixControl ?? 'off', (v) => put({ transfer: { ...tr(), mixControl: (CONTROLS.some((c) => c[0] === v) ? v : 'off') as NonNullable<BrushShape['transfer']['mixControl']> } }));
    slide('Fade Steps (dabs, for every Fade control)', 1, 1000, 1, () => tr().fadeSteps ?? 100, (v) => put({ transfer: { ...tr(), fadeSteps: v } }));

    const po = (): NonNullable<BrushShape['pose']> => s().pose ?? defaultShape().pose as NonNullable<BrushShape['pose']>, putPose = (patch: Partial<NonNullable<BrushShape['pose']>>): void => put({ pose: { ...po(), ...patch } });
    heading('Brush Pose', 'pose', 'pose', { get: () => po().on, set: (v) => putPose({ on: v }) }, 'Holds the pen at fixed values, whatever the pointer reports.');

    heading('Noise', 'noise', 'noise', { get: () => !!s().noise, set: (v) => put({ noise: v }) }, 'Roughens the soft edge of the tip.');
    heading('Wet Edges', 'wetEdges', 'wetEdges', { get: () => !!s().wetEdges, set: (v) => put({ wetEdges: v }) }, 'Makes the middle of the stroke lighter than its rim, as watercolour does.');
    slide('Tilt X (°)', -90, 90, 1, () => po().tiltX, (v) => putPose({ tiltX: v }));
    slide('Tilt Y (°)', -90, 90, 1, () => po().tiltY, (v) => putPose({ tiltY: v }));
    slide('Rotation (°)', 0, 359, 1, () => po().rotation, (v) => putPose({ rotation: v }));
    check('Override Pressure', () => po().usePressure, (v) => putPose({ usePressure: v }));
    slide('Pressure (%)', 0, 100, 1, () => po().pressure, (v) => putPose({ pressure: v }));

    heading('Build-up', 'buildup', undefined, { get: () => airbrushState.on, set: (v) => { airbrushState.on = v; this.engine.emit('options', null); } }, 'Airbrush: paint builds up while the pointer rests.');
    slide('Build-up Interval (ms between dabs)', 10, 500, 1, () => airbrushState.interval, (v) => { airbrushState.interval = v; this.engine.emit('options', null); });

    heading('Smoothing', 'smoothing');
    slide('Smoothing (%)', 0, 100, 1, () => smoothingState.value, (v) => { smoothingState.value = v; this.engine.emit('options', null); });
    pick('Smoothing Mode', [['trail', 'Trailing point'], ['string', 'Pulled string']], () => smoothingState.mode, (v) => { smoothingState.mode = v === 'string' ? 'string' : 'trail'; this.engine.emit('options', null); });
    check('Catch-up on Stroke End', () => smoothingState.catchUp, (v) => { smoothingState.catchUp = v; this.engine.emit('options', null); });
    check('Adjust for Zoom', () => smoothingState.zoomAdjust, (v) => { smoothingState.zoomAdjust = v; this.engine.emit('options', null); });

    heading('Pen Pressure Curve', 'curve');
    const curve = pressureCurveRow('Draw the response', (v) => { this.engine.pressureCurve = v; this.saveCurve(v); });
    page.append(curve.el);
    this.rows.push({ el: curve.el, sync: () => curve.set(this.engine.pressureCurve) });
    const kc = recalled('Brush Settings', 'curve');
    if (typeof kc === 'string') { try { const v = JSON.parse(kc); if (Array.isArray(v) && v.length >= 2 && v.every((n) => typeof n === 'number')) this.engine.pressureCurve = v; } catch { /* the straight line stands */ } }

    this.button('New Brush Preset', 'ghost', () => { this.newPreset ??= new NewBrushPresetDialog(this.engine); this.newPreset.show(); });
    this.button('Reset', 'ghost', () => { this.engine.brushShape = mergeShape(this.engine.brushShape, defaultShape()); this.saveShape(); this.sync(); });
    this.button('Done', 'primary', () => this.close());
  }

  private saveCurve(v: number[] | null): void { remembered('Brush Settings', 'curve', JSON.stringify(v)); }

  private sync(): void { for (const r of this.rows) r.sync(); for (const g of this.grids) g(); this.redraw(); }

  private watching = false;

  show(): void {
    if (this.isOpen) return;
    // A brush changed elsewhere while the dialog shows (the options bar, a shortcut, an agent) is followed here, at most
    // once a frame; a field being typed in keeps its text (setValue leaves the focused field alone).
    if (!this.watching) {
      this.watching = true;
      let pending = 0;
      this.engine.on('options', () => { if (this.isOpen && !pending) pending = requestAnimationFrame(() => { pending = 0; if (this.isOpen) this.sync(); }); });
    }
    const last = recalled('Brush Settings', 'section');
    this.choose(typeof last === 'string' ? last : 'tip');
    this.sync();
    this.open(this.scrim.querySelector<HTMLElement>('.cv-bs-item.is-active .cv-bs-name, .cv-bs-brushes.is-active'));
  }
}
