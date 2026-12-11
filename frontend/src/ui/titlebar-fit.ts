import { setClass } from './dom';

/** The deepest step the title row can take: each drops or narrows one part more (shell.css, `.cv-titlebar[data-fit]`). */
const STEPS = 6;

/** Keeps the title row on one line at every window width, interface size and language. Measured, not guessed: the
 *  menus' width changes with the language and the interface size scales everything, so fixed breakpoints were wrong
 *  in both directions (2.11.1). On each change of size it takes the least step at which the title tools end inside
 *  the row: 1 narrows the workspace list, 2 drops the light or dark button, 3 command search, 4 the Claude Code and
 *  terminal buttons, 5 the workspace list, 6 lets the menus scroll. Everything dropped is also in the menus. The centred
 *  app title is shown only where it clears the menus and the tools. Writes happen in the resize callback, before the
 *  frame is painted, and only when a value changes, so nothing is seen to jump. */
export function fitTitlebar(bar: HTMLElement): void {
  const menus = bar.querySelector<HTMLElement>('.cv-menubar'), tools = bar.querySelector<HTMLElement>('.cv-title-tools');
  const zoom = bar.querySelector<HTMLElement>('.cv-zoom'), app = bar.querySelector<HTMLElement>('.cv-tb-app'), doc = bar.querySelector<HTMLElement>('.cv-tb-doc');
  if (!tools) return;
  let busy = false;
  const right = (): number => {
    const r = bar.getBoundingClientRect(), scale = bar.offsetWidth ? r.width / bar.offsetWidth : 1;
    return r.right - (parseFloat(getComputedStyle(bar).paddingRight) || 0) * scale;
  };
  const overflows = (): boolean => {
    const t = tools.getBoundingClientRect();
    return t.width > 0 && t.right > right() + 0.5;
  };
  const step = (n: number): void => {
    const want = n ? String(n) : null;
    if (bar.getAttribute('data-fit') !== want) { if (want) bar.setAttribute('data-fit', want); else bar.removeAttribute('data-fit'); }
  };
  const fit = (): void => {
    if (busy) return;
    busy = true;
    try {
      let n = 0;
      step(0);
      while (overflows() && n < STEPS) step(++n);
      if (app) {
        const a = app.getBoundingClientRect(), left = Math.max(menus?.getBoundingClientRect().right ?? 0, doc?.getBoundingClientRect().right ?? 0), end = (zoom ?? tools).getBoundingClientRect().left;
        setClass(app, 'is-crowded', a.width > 0 && (a.left < left + 12 || a.right > end - 12));
      }
    } finally { busy = false; }
  };
  const watch = new ResizeObserver(fit);
  for (const n of [bar, menus, tools]) if (n) watch.observe(n);
  fit();
}
