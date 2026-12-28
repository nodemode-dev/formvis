import { api, ApiError, type DrawingPage } from '../../io/api';
import { tf } from '../../io/bridge';
import { Dialog, confirmAction } from '../dialogs';
import { el, setHidden, setText } from '../dom';
import { t } from '../i18n';
import { toast } from '../toast';
import type { SvgBring, SvgChoice } from './svg-import';

/** Drawings the engine's drawing reader turns into SVG pages. */
export const DRAWING_ACCEPT = '.cdr,.cmx';
export const isDrawing = (f: { name: string }): boolean => /\.(cdr|cmx)$/i.test(f.name);
const LIMIT_SIDE = 30000;
export interface DrawnPage { file: File; choice: SvgChoice }

/** What a .cdr or .cmx drawing asks as it opens or is placed: which pages, how they come in, and at what resolution.
 *  The page list shows only when there are several. */
export class DrawingPagesDialog extends Dialog {
  private readonly info = el('<p class="cv-note"></p>');
  private readonly list = el('<div class="cv-list" role="group" aria-label="Pages" data-role="drawing-pages"></div>');
  private readonly how = el<HTMLSelectElement>('<select class="cv-input" aria-label="Bring in as" data-role="drawing-bring-as"><option value="smart"></option><option value="shapes"></option><option value="pixels"></option></select>');
  private readonly ppi = el<HTMLInputElement>('<input class="cv-input" type="number" min="1" max="2400" step="1" value="300" aria-label="Pixels per inch" data-role="drawing-ppi">');
  private readonly note = el('<p class="cv-note" role="status"></p>');
  private readonly go: HTMLButtonElement;
  private pages: DrawingPage[] = [];
  private answer: ((v: Array<{ page: number; choice: SvgChoice }> | null) => void) | null = null;

  constructor() {
    super('Import Drawing', 440);
    const row = (label: string, c: HTMLElement): HTMLElement => { const r = el(`<label class="cv-dialog-row"><span>${label}</span></label>`); r.append(c); return r; };
    this.body.append(this.info, this.list, row('Bring in as', this.how), row('Pixels per inch', this.ppi), this.note);
    this.button('Cancel', 'ghost', () => this.close());
    this.go = this.button('Import', 'primary', () => this.done(this.chosen()));
    for (const c of [this.list, this.how, this.ppi]) c.addEventListener('input', () => this.paint());
    this.remember([this.list]);
  }

  private size(p: DrawingPage): { width: number; height: number } {
    const k = this.how.value === 'shapes' ? 96 : Number(this.ppi.value);
    return { width: Math.max(1, Math.round(p.width * k)), height: Math.max(1, Math.round(p.height * k)) };
  }

  private chosen(): Array<{ page: number; choice: SvgChoice }> {
    const on = Array.from(this.list.querySelectorAll<HTMLInputElement>('input')).map((i) => i.checked);
    return this.pages.flatMap((p, page) => (on[page] ? [{ page, choice: { ...this.size(p), how: this.how.value as SvgBring, resolution: Number(this.ppi.value) } }] : []));
  }

  private paint(): void {
    const got = this.chosen(), over = got.some(({ choice }) => !(choice.width <= LIMIT_SIDE && choice.height <= LIMIT_SIDE)), shapes = this.how.value === 'shapes';
    this.ppi.disabled = shapes;
    setText(this.note, !got.length ? t('Choose at least one page.') : over ? t('Enter a size the document can hold.') : shapes ? t('Shape layers use the size the file declares.') : got.length === 1 ? `${t('Comes in at')} ${got[0].choice.width} ${t('by')} ${got[0].choice.height} px` : tf('{n} pages chosen', { n: got.length }));
    this.go.disabled = !got.length || over || !(Number(this.ppi.value) > 0);
  }

  show(name: string, pages: DrawingPage[]): Promise<Array<{ page: number; choice: SvgChoice }> | null> {
    this.pages = pages;
    ['Smart layer, sharp when scaled', 'Editable shape layers', 'Pixels'].forEach((l, i) => setText(this.how.options[i], t(l)));
    setText(this.info, pages.length > 1 ? tf('{name} has {n} pages. Each comes in on its own.', { name, n: pages.length }) : name);
    this.list.replaceChildren(...pages.map((p, i) => {
      const r = el('<label class="cv-list-row"><input type="checkbox" checked><span class="cv-list-name"></span><span class="cv-list-meta"></span></label>');
      setText(r.querySelector('.cv-list-name') as HTMLElement, `${t('Page')} ${i + 1}`);
      setText(r.querySelector('.cv-list-meta') as HTMLElement, `${p.width.toFixed(2)} ${t('by')} ${p.height.toFixed(2)} in`);
      return r;
    }));
    setHidden(this.list, pages.length < 2);
    this.open(this.go);
    for (const i of Array.from(this.list.querySelectorAll<HTMLInputElement>('input'))) i.checked = true;
    this.paint();
    return new Promise((res) => { this.answer = res; });
  }

  private done(v: Array<{ page: number; choice: SvgChoice }> | null): void { const a = this.answer; this.answer = null; super.close(); a?.(v); }
  close(): void { if (this.answer) this.done(null); else super.close(); }

  /** A drawing read by the engine and the pages the person chose, each as an SVG file; none when it was cancelled. A
   *  drawing reader that is not installed is offered, and the file read once it is. */
  async bring(f: File): Promise<DrawnPage[]> {
    let read: Awaited<ReturnType<typeof api.drawingPages>>;
    try { read = await api.drawingPages(f, f.name); } catch (err) {
      if (!(err instanceof ApiError && err.status === 424)) throw err;
      if (!(await confirmAction(t('Install the drawing reader?'), t('formvis needs a small extra program to open .cdr and .cmx drawings. It is downloaded once from GitHub, checked, and kept in the data folder.'), 'Install'))) return [];
      toast('Installing the drawing reader...');
      await api.installDrawingReader();
      read = await api.drawingPages(f, f.name);
    }
    const picks = await this.show(f.name, read.pages), stem = f.name.replace(/\.[^.]+$/, '');
    if (!picks) return [];
    if (read.warnings.length) toast(`${f.name}: ${read.warnings.slice(0, 3).join(' ')}${read.warnings.length > 3 ? ` (+${read.warnings.length - 3})` : ''}`, 'info');
    return picks.map(({ page, choice }) => ({ file: new File([read.pages[page].svg], `${stem}${read.pages.length > 1 ? ` ${t('Page')} ${page + 1}` : ''}.svg`, { type: 'image/svg+xml' }), choice }));
  }
}
