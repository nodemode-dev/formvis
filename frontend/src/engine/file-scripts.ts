import type { Doc, ID, Layer } from './types';
import { docTransform, effectsActive } from './types';
import { Raster } from './surface';
import { invert, mul, placement, setMat } from './geometry';
import { visibleBounds } from './distort';
import { renderDoc, type Renderer } from './renderer';
import { vectorCoverage } from './vector-mask';
import { shapedMask } from './layer-masks';

/** File > Scripts (DEV_PLAN 30.1): Delete All Empty Layers, Flatten All Layer Effects and Flatten All
 *  Masks as pure planners over a document. Each returns the layer changes; the engine applies them as one step. */

/** The patch that turns a live type, shape, fill or smart-object layer into plain pixels, looking as it does now. */
const PLAIN = { smart: null, text: null, vector: null, shape: null, fillContent: null } as const;

/** Whether a layer is plain pixels with nothing left in them: no raster, or a raster with every pixel transparent.
 *  Adjustment, fill, type, shape and smart-object layers, tiled layers and the Background are never empty. */
function emptyPixels(l: Layer, background: ID | null): boolean {
  if (l.isGroup || l.adjustment || l.fillContent || l.text || l.vector || l.shape || l.smart || l.tiled || l.id === background) return false;
  return !l.raster || !visibleBounds(l.raster);
}

/** The ids to delete for Delete All Empty Layers: empty pixel layers, then every group left with nothing in it
 *  (found again after each round, so a group emptied by the first round goes too). Artboards and frames stay, as
 *  they are deliberate. Counts the layers and groups separately. */
export function emptyLayerIds(doc: Doc, background: ID | null): { ids: Set<ID>; layers: number; groups: number } {
  const gone = new Set<ID>();
  let layers = 0, groups = 0;
  for (const l of doc.layers) if (emptyPixels(l, background)) { gone.add(l.id); layers++; }
  for (let again = true; again;) {
    again = false;
    for (const g of doc.layers) {
      if (!g.isGroup || gone.has(g.id) || g.artboard || g.frame) continue;
      if (doc.layers.some((c) => c.parentId === g.id && !gone.has(c.id))) continue;
      gone.add(g.id); groups++; again = true;
    }
  }
  return { ids: gone, layers, groups };
}

/** The layers a bake changes pixels of: a pixel layer, or a type, shape or fill layer that is rasterized by it.
 *  Groups, adjustment layers, smart objects and tiled layers are left as they are. */
function bakeable(l: Layer): boolean {
  return !l.isGroup && !l.adjustment && !l.smart && !l.tiled && !!l.raster;
}

/** Flatten All Layer Effects: each styled layer drawn alone at the document's size with its effects and the masks that
 *  are on (its clip and group left out), those masks and the effects then cleared; a mask that is off stays on the
 *  layer. The layer's opacity stays on it, so the look is unchanged. Returns the patches by id and how many type, shape
 *  or fill layers were rasterized on the way. */
export function bakeEffects(doc: Doc, work: Renderer, only?: ReadonlySet<ID>): { patches: Map<ID, Partial<Layer>>; rasterized: number } {
  const patches = new Map<ID, Partial<Layer>>();
  let rasterized = 0;
  for (const l of doc.layers) {
    if (!bakeable(l) || !effectsActive(l.effects) || (only && !only.has(l.id))) continue;
    const masked = !!l.mask?.enabled && !!l.mask.raster, shaped = !!l.vectorMask?.enabled;
    const alone: Layer = { ...l, parentId: null, clipId: null, visible: true, opacity: 1, blend: 'normal', blendIf: null, knockout: 'none', mask: masked ? l.mask : null, vectorMask: shaped ? l.vectorMask : null };
    const out = renderDoc(work, { ...doc, layers: [alone] });
    const r = new Raster(out.width, out.height);
    r.ctx.drawImage(out as CanvasImageSource, 0, 0);
    r.touch();
    if (l.text || l.vector || l.shape || l.fillContent) rasterized++;
    patches.set(l.id, { ...PLAIN, raster: r, transform: docTransform(r.width, r.height), effects: null, fill: 1, ...(masked ? { mask: null } : l.mask && l.mask.placement === null ? { mask: { ...l.mask, placement: { ...l.transform } } } : {}), ...(shaped ? { vectorMask: null } : {}) });
  }
  return { patches, rasterized };
}

/** Flatten All Masks: each layer mask (when on) and vector mask (when on) multiplied into the layer's pixels and
 *  removed; a mask that is off is dropped unchanged, as Apply Layer Mask does. Returns the patches by id, the number
 *  of masks applied and how many type, shape or fill layers were rasterized on the way. */
export function bakeMasks(doc: Doc): { patches: Map<ID, Partial<Layer>>; masks: number; rasterized: number } {
  const patches = new Map<ID, Partial<Layer>>();
  let masks = 0, rasterized = 0;
  for (const l of doc.layers) {
    if (!bakeable(l) || (!l.mask && !l.vectorMask)) continue;
    const src = l.raster as Raster, out = src.clone(), ctx = out.ctx, toLayer = invert(placement(l.transform, out.width, out.height));
    const m = l.mask, v = l.vectorMask;
    if (m?.raster && m.enabled) {
      const place = mul(toLayer, placement(m.placement ?? l.transform, m.raster.width, m.raster.height)), shape = (shapedMask(m) ?? m.raster).canvas;
      ctx.save();
      ctx.globalCompositeOperation = 'destination-in';
      if (m.placement) {
        const k = new Raster(out.width, out.height), kc = k.ctx;
        kc.fillStyle = '#fff';
        kc.fillRect(0, 0, out.width, out.height);
        setMat(kc, place);
        kc.globalCompositeOperation = 'destination-out';
        kc.fillRect(0, 0, m.raster.width, m.raster.height);
        kc.globalCompositeOperation = 'source-over';
        kc.drawImage(shape, 0, 0);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(k.canvas as CanvasImageSource, 0, 0);
      } else {
        setMat(ctx, place);
        ctx.drawImage(shape, 0, 0);
      }
      ctx.restore();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    if (v?.enabled) {
      const cov = vectorCoverage(v, doc.width, doc.height);
      ctx.save();
      ctx.globalCompositeOperation = 'destination-in';
      setMat(ctx, toLayer);
      if (cov) ctx.drawImage(cov.surface as CanvasImageSource, 0, 0);
      ctx.restore();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    out.touch();
    masks += (m ? 1 : 0) + (v ? 1 : 0);
    if (l.text || l.vector || l.shape || l.fillContent) rasterized++;
    patches.set(l.id, { ...PLAIN, raster: out, mask: null, vectorMask: null });
  }
  return { patches, masks, rasterized };
}
