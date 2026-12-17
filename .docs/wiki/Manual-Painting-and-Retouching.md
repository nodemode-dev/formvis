# Manual: Painting and Retouching

Brushes, erasers, cloning, healing, removing things, and reshaping a picture. Back to [[User-Manual]].

## Where paint goes

The brushes, the Paint Bucket, the Gradient and the retouching tools work on the layer you are on. With a folder selected they work on the top visible pixel layer inside it. With the layer's mask targeted they paint the mask (a tool that works only on pixels, such as Smudge or Liquify, says so and paints the pixels). On a type, shape, fill or smart object layer a tool asks to rasterize it first. A stroke stays inside the selection if there is one, and each stroke is one undo step.

## Brushes

- **Brush (B), Pencil, Color Replacement, Mixer Brush.** Size and hardness are in the options bar; `[` and `]` change the size, Shift+`[` and Shift+`]` the hardness, and the number keys set the opacity. Right-drag on the canvas resizes the brush (with Shift, the hardness).
- **Window > Brush Settings...** (F5) sets the tip (angle, roundness, spacing) and Shape Dynamics, Scattering, Texture, Dual Brush, Color Dynamics, Transfer, Noise and Wet Edges. A setting that is off leaves the stroke as a plain round brush paints it.
- **The Brushes panel** lists presets and imports `.abr` files. Window > Brush Presets saves, renames, moves and deletes presets.
- **Pen pressure, tilt and twist** drive size and flow where the pen reports them; a touch screen's force and a Mac's Force Touch trackpad do too. A mouse paints at full pressure.
- **Smoothing** steers the stroke behind the pointer; **Airbrush** builds color while you hold.
- **Quick Shape** (on by default for the Brush, Pencil and Eraser): hold still at the end of a stroke for about half a second and a stroke that looks like a line, an ellipse or a rectangle is redrawn as that shape.
- **Mixer Brush:** Wet, Mix and Load set how much paint it picks up and carries; Alt-click loads it from the canvas.
- **Art History Brush (Y):** paints stylized strokes in the colors of a History snapshot.

## Erasers

Eraser (E), Background Eraser (erases a color by sampling) and Magic Eraser (erases similar pixels in one click).

## Cloning and healing

| Tool | Use it to |
| --- | --- |
| Spot Healing (J) | Click or paint over a blemish; it fills from around it |
| Healing Brush | Alt-click a source, then paint; it blends into the surroundings |
| Patch | Draw round an area and drag it to a clean place |
| Content-Aware Move | Move a selected object and fill where it was |
| Red Eye | Click a red pupil |
| Clone Stamp (S) | Alt-click a source, then paint an exact copy (Sample: Current Layer, Current & Below or All Layers) |
| Pattern Stamp | Paint with a pattern |
| Remove | Paint over what should go; its options also find wires and cables, people other than the subject, and distractions |

**Window > Clone Source** keeps five sources for the Clone Stamp and the Healing Brush, each with its own position, scale, angle and flips, and an overlay that shows the source as you paint.

## Selection-Aware Fill

1. Select what should go.
2. Edit > Selection-Aware Fill....
3. Sampling Area: Auto, Rectangular, or Custom (paint the places the fill should prefer; Alt erases).
4. Optional adaptations (Color, Rotation, Scale, Mirror) start off; turn them on for small holes only, since they slow the search.
5. Choose Output To and click OK.

**Quick Selection-Aware Fill** (Shift+Backspace) fills at once with the defaults.

## Tone and focus

- **Dodge and Burn** (Range, Exposure, Protect Tones) and **Sponge** (Saturate or Desaturate, Flow, Vibrance).
- **Blur, Sharpen and Smudge** share the Smear tool (R).

## Reshaping

- **Filter > Liquify...** (Shift+Ctrl+X): Forward Warp, Reconstruct, the Twirls, Pucker and Bloat, Freeze Mask and Thaw Mask. Find faces and the Face-Aware sliders reshape the eyes, nose, mouth, forehead, chin and face width (the face finder downloads once, 232 KB).
- **Filter > Vanishing Point...** (Alt+Ctrl+V): click a surface's four corners to make a perspective plane, then Paste a layer onto it or Stamp (clone) in perspective.

## Other helpers

- **Gradient (G)** and **Paint Bucket.** Click the gradient in the options bar for the Gradient Editor: color stops below the bar, opacity stops above, midpoints between.
- **Edit > Fill > Fill with History** (Alt+Ctrl+Backspace) paints from the step marked in the History panel's source column.
- **Edit > Compare with...** makes a new document showing where two open documents differ.
- **Window > Reference** keeps reference pictures beside your work for this session.
- On very large pictures a stroke uses memory only around where it paints; work that would not fit is refused with a message, not lost.

## Related

[[Manual-Layers-and-Selections]] · [[Brushes]] · [[Keyboard-Shortcuts]]
