import { resizeMask } from './filters';
import { contourCurve, type ContourId } from './style-extras';
import type { BevelEffect } from './types';

/** Bevel & Emboss's Whole Surface lighting (2.19.0), the way .psd files are drawn, beside formvis's own Edges Only.
 *  The light on every pixel of the shape, its flat face too, goes through the gloss contour; what comes out brighter
 *  than the flat face's own light is highlight, what comes out darker is shadow. With Edges Only the contour shapes the
 *  highlight and the shadow after they are split, so a flat face is never touched. */

/** How far the slope runs from the edge: the size, or half of it to each side for the embosses. */
export const surfaceReach = (style: BevelEffect['style'], size: number): number => (style === 'emboss' || style === 'pillow' ? size / 2 : size);

/** How high the shape stands, in the units its height map runs 0 to 1: a chisel climbs its size at 100 percent depth, Smooth 0.8 of it. */
export const surfaceRise = (bv: BevelEffect, size: number): number => (bv.depth / 100) * (bv.technique ? size : 0.8 * surfaceReach(bv.style, size));

const DIRECT = 10, TAIL = 0.0208;
/** Smooth's height map: the coverage under a Gaussian of half the reach, cut off at the reach, so the slope ends there
 *  and the face past it is flat. Past `DIRECT` pixels `boxes` gives the same Gaussian by three box blurs, whose share
 *  beyond the reach (`TAIL`) is taken off the ends. */
export function surfaceHeight(A: Float32Array, w: number, h: number, reach: number, boxes: (radius: number) => Float32Array): Float32Array {
  if (reach > DIRECT) {
    const H = boxes(Math.round((reach - 1) / 2));
    for (let i = 0; i < H.length; i++) H[i] = Math.min(1, Math.max(0, (H[i] - TAIL) / (1 - 2 * TAIL)));
    return H;
  }
  const taps: number[] = [];
  for (let t = 0; t < reach; t++) taps.push(Math.exp((-2 * t * t) / (reach * reach)) * Math.min(1, reach - t));
  const sum = taps.reduce((s, v, t) => s + (t ? 2 * v : v), 0), K = Float32Array.from(taps, (v) => v / sum);
  const along = (src: Float32Array, lines: number, length: number, step: number, next: number): Float32Array => {
    const out = new Float32Array(src.length);
    for (let l = 0; l < lines; l++) {
      for (let i = 0, o = l * next; i < length; i++) {
        let s = K[0] * src[o + i * step];
        for (let t = 1; t < K.length; t++) s += K[t] * (src[o + Math.max(0, i - t) * step] + src[o + Math.min(length - 1, i + t) * step]);
        out[o + i * step] = s;
      }
    }
    return out;
  };
  return along(along(A, h, w, 1, w), w, h, w, 1);
}

/** Where the light shows, 0 to 1: the shape for an inner or stroke bevel, the band `reach` wide round it for an outer one, both for the embosses. */
export function surfaceRegion(A: Float32Array, w: number, h: number, style: BevelEffect['style'], reach: number): Float32Array {
  if (style === 'inner' || style === 'stroke') return A;
  const mask = new Uint8Array(A.length), out = new Float32Array(A.length);
  for (let i = 0; i < mask.length; i++) mask[i] = Math.round(A[i] * 255);
  const grown = resizeMask(mask, w, h, reach);
  for (let i = 0; i < out.length; i++) {
    const g = Math.max(A[i], grown[i] / 255);
    out[i] = style === 'outer' ? Math.min(g, 1 - A[i]) : g;
  }
  return out;
}

const STEPS = 1024;
/** The light `shade` (0 to 1) through the gloss contour, as highlight above 0 and shadow below it, each to 1; `flat` is the flat face's own light. */
export function surfaceSplit(gloss: ContourId | undefined, flat: number): (shade: number) => number {
  const curve = contourCurve(gloss), table = new Float32Array(STEPS + 1);
  for (let i = 0; i <= STEPS; i++) table[i] = curve ? Math.min(1, Math.max(0, curve(i / STEPS))) : i / STEPS;
  const up = Math.max(1e-6, 1 - flat), down = Math.max(1e-6, flat);
  return (shade) => {
    const t = Math.min(1, Math.max(0, shade)) * STEPS, i = Math.min(STEPS - 1, Math.floor(t)), lit = table[i] + (table[i + 1] - table[i]) * (t - i);
    return (lit - flat) / (lit > flat ? up : down);
  };
}
