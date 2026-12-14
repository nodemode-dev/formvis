import type { RGB } from '../../engine';
import type { ToolContext, ToolPointer } from '../registry';

/** Alt held with a painting tool: a temporary Eyedropper (issue #55). The press samples the foreground, a drag keeps
 *  sampling, and the sample ring shows the new colour on its top half and the colour the press began from on its
 *  bottom half, as the Eyedropper does (its Sample Ring option turns the ring off for both). */
let original: RGB | null = null;

function take(ctx: ToolContext, p: ToolPointer, keepBg: boolean): void {
  const e = ctx.engine, c = e.sampleColor(p.doc);
  if (!c) return;
  if (keepBg) e.setColors(c, e.bg); else e.setColors(c);
  if (original) e.setSampleRing({ at: p.doc, sampled: c, original });
}

/** On a press: true when Alt made it a sample, and the tool does nothing else with it. */
export function altSampleDown(ctx: ToolContext, p: ToolPointer, keepBg = false): boolean {
  if (!p.alt) return false;
  original = { ...ctx.engine.fg };
  take(ctx, p, keepBg);
  return true;
}

/** On a move: true while an Alt sample is being dragged. */
export function altSampleMove(ctx: ToolContext, p: ToolPointer, keepBg = false): boolean {
  if (!original) return false;
  take(ctx, p, keepBg);
  return true;
}

/** On a release or cancel: true when it ended an Alt sample (the ring goes). */
export function altSampleEnd(ctx: ToolContext): boolean {
  if (!original) return false;
  original = null;
  ctx.engine.setSampleRing(null);
  return true;
}
