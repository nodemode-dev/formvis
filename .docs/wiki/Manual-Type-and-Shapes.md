# Manual: Type, Shapes and Paths

Editable text, vector shapes, the Pen, artboards and markup. Back to [[User-Manual]].

## Type

1. Pick the Type tool and click for point text, or drag a box for paragraph text.
2. Type. The options bar and the Properties panel set the font, style, size, leading, kerning, tracking, scale, baseline shift, color, Faux Bold and Italic, caps, underline and strikethrough, the alignments, indents and spacing, anti-aliasing, and horizontal or vertical type.
3. Pick another tool to finish.

- While typing in an existing type layer, Ctrl-drag (Cmd-drag) a corner of its box to scale it; add Shift to turn it. The typing, the scale and the turn are one undo step.
- **Layer > Type** has Check Spelling..., Find and Replace Text..., Paste Lorem Ipsum, Orientation, Language Options, Text Direction, Anti-Alias, Style, OpenType features, Convert to Point or Paragraph Text, Create Work Path, Convert to Shape, Resolve and Replace Missing Fonts, Add Font Files..., Add Web Font..., Type on Arc, Type on Circle and the text-in-shape commands.
- **Layer > Warp Text...** bends the text; **Type on Path...** runs it along a path.
- Type Mask tools make a selection in the shape of text.
- Spelling check follows the interface language only for English, Spanish and Italian.

## Text in Shape

Text in Shape fills any closed outline with text that wraps to it and stays editable.
1. Draw a shape (a triangle, a star, any custom shape).
2. With the Type tool, click inside it while it is the selected layer (Shift-click for point text on top instead).
3. The shape fills with placeholder words, already selected; type to replace them.

The same command is in Layer > Text in Shape, the Type tool's Text in Shape button, a shape layer's Fill with Text button in Properties and the layer's right-click menu. It also takes a selected path, the selection or a layer's visible pixels as the shape. Layer > Type > Release Text from Shape turns it back into paragraph text. Saved as a PSD it is area type framed by the shape's outline, so it stays in the shape in other editors.

## Shapes

- The shape tools (U) draw rectangles, ellipses, triangles, polygons, stars, lines, arrows and custom shapes, as shape layers, paths or pixels, with a fill and a stroke (solid, dashed or dotted; inside, centered or outside).
- **Layer > Shape:** New Shape Layer from Path, the color and style commands, Copy and Paste Shape Style, Corner Radii..., and Apply Redactions.
- **Layer > Combine Shapes:** Unite, Subtract Front Shape, Intersect Shape Areas, Exclude Overlapping Shapes, and Merge Shape Components.
- Edit > Define Custom Shape... saves a path as a custom shape; the Shapes panel (Window) holds them.

## Vector artwork

A vector artwork layer holds a whole drawing (paths, type, gradients, symbols, pictures) that stays editable and is drawn from its paths at any zoom, size and export scale.

- **Layer > New > Vector Layer...** opens an empty artboard the size of the canvas in the vector editor. **Done** makes the layer; **Cancel** leaves the document as it was.
- **Layer > Vector Artwork > Edit Vector Artwork...**, or a double-click on the layer's picture, opens it again. The layer keeps its place, scale, turn, mask, style and blend mode.
- **Layer > Vector Artwork > Place Vector Artwork...** brings in an `.svg`, `.svgz` or FormPath `.fpth` file; a FormPath project makes a layer for each artboard. File > Open and dropping an `.fpth` on the window work too.
- **Convert Shape Layer to Vector Artwork** turns the selected shape layers into artwork that looks the same. A sweep gradient becomes a linear one and a pattern its plain color, and FormVis says so.
- **Rasterize Vector Artwork** turns the selected layers into pixels at the size they show.
- The project keeps the drawing. A PSD holds it as a smart object with an SVG inside, which FormVis opens as vector artwork again. It needs an RGB, CMYK or Lab document.

## The Pen and paths

- The **Pen** draws Bézier paths, or in Shape mode makes a shape layer from each closed path. With Auto Add/Delete on, clicking a path adds a point and clicking a point deletes it. **Freeform Pen**, **Curvature Pen** and **Convert Point** are in the same slot.
- **Path Selection** and **Direct Selection** move and reshape paths.
- The **Paths** panel turns a path into a selection, fills it or strokes it (Edit > Fill Path..., Stroke Path...).

## Artboards and frames

- The **Artboard** tool (V, with Move) makes artboards: drag on empty canvas to make one, drag its handles to resize, drag inside to move it with its contents, and use the "+" beside it to add another. The options bar has size presets.
- **Layer > New > Artboard...**, **Artboard from Group...**, **Frame from Layers**. The **Frame** tool draws a frame that holds a picture.
- Limits: an artboard cannot grow to the left or up, Shift and Alt do nothing while resizing, and only top-level artboards are read from a PSD.

## Markup, notes and counts

The **Markup** tool (with Note and Count, I) marks a picture in one drag: an arrow, a callout, a highlight or a redaction box, each its own layer. **Apply Redactions** burns the boxes into every layer beneath, so what they hid is gone from layered files too. **Note** pins a text note; **Count** numbers things you click.

## Related

[[Manual-Layers-and-Selections]] · [[Manual-Files-and-Export]] · [[Tools]]
