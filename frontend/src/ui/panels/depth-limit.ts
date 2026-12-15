import { el, q, setDisabled } from '../dom';
import { checkRow, rangeRow, sliderRow } from './controls';

export interface DepthLimit { near: number; far: number; feather: number; detail: boolean }

/** The Limit by depth rows of a dialog that edits through the selection: off until ticked, then the edit stays inside
 *  the shared depth map between far and near, softened by feather. The rows are built once and only enable or disable. */
export function depthLimitRows(changed: () => void = () => undefined): { el: HTMLElement; value(): DepthLimit | null } {
  const s = { on: false, near: 100, far: 60, feather: 10, detail: false };
  const root = el('<div class="cv-panel-section"></div>');
  // Far to near as one gradient bar from far (dark) to near (bright), as a depth map reads (issue #59).
  const span = rangeRow('Far to near (%)', 0, 100, 2, (v) => { s.far = v[0]; s.near = v[1]; changed(); });
  const feather = sliderRow('Feather (%)', 0, 50, 1, (v) => { s.feather = v; changed(); });
  const detail = checkRow('Fine depth detail (slower)', (v) => { s.detail = v; changed(); });
  const fields = [q<HTMLInputElement>(feather.el, 'input[type="range"]'), q<HTMLInputElement>(feather.el, 'input.cv-num'), ...Array.from(span.el.querySelectorAll<HTMLInputElement>('input')), q<HTMLInputElement>(detail.el, 'input')];
  const apply = (): void => { for (const f of fields) setDisabled(f, !s.on); span.el.classList.toggle('is-off', !s.on); };
  const on = checkRow('Limit by depth', (v) => { s.on = v; apply(); changed(); });
  span.set([s.far, s.near]); feather.set(s.feather);
  apply();
  root.append(on.el, span.el, feather.el, detail.el);
  return { el: root, value: () => (s.on ? { near: s.near, far: s.far, feather: s.feather, detail: s.detail } : null) };
}
