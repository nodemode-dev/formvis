# Manual: Layers and Selections

Building a picture from layers, and choosing which part of it a tool or command changes. Back to [[User-Manual]].

## Kinds of layer

| Kind | What it is | How to make one |
| --- | --- | --- |
| Pixel layer | Ordinary pixels | Layer > New > Layer... (Shift+Ctrl+N) |
| Type | Editable text | The Type tool ([[Manual-Type-and-Shapes]]) |
| Shape | Editable vector shape | A shape tool or the Pen in Shape mode |
| Smart object | Keeps its original, with filters that stay editable | Layer > Smart Objects > Convert to Smart Object, or File > Place Embedded... |
| Vector artwork | A whole drawing, sharp at any size | Layer > New > Vector Layer... ([[Manual-Type-and-Shapes]]) |
| Fill layer | Solid Color, Gradient or Pattern covering the canvas | Layer > New Fill Layer |
| Adjustment layer | Changes what is below without changing its pixels | Layer > New Adjustment Layer ([[Manual-Adjustments-and-Filters]]) |
| Group | A folder that passes its contents through | Layer > New > Group from Layers... or Group Layers (Ctrl+G) |
| Artboard | A folder that clips its contents to a size | The Artboard tool or Layer > New > Artboard... |
| Relight | Virtual lights over what is below | Generate > Relight Layer... |
| Video layer | A clip on the timeline | Layer > Video Layers ([[Manual-Timeline-and-Video]]) |

Each layer has a blend mode (27 of them), opacity and fill, a layer mask and a vector mask, and layer styles. A clipping mask shows a layer only where the layer below has pixels (Option-click, Alt-click on Windows and Linux, the lower edge of a row in the Layers panel).

## The Layers panel

- Click to select, Ctrl-click (Cmd-click on a Mac) to add, Shift-click to select the run between. The eye hides a layer.
- Drag a layer, a folder or several layers onto any button at the bottom of the panel to run it on them (Link, Layer Style, Add Mask, New Fill or Adjustment Layer, Clipping Mask, New Folder, Duplicate, Delete). Esc cancels a drag.
- Right-click a layer for Duplicate, Delete, Rename, the Smart Objects, Shape, Layer Style and Layer Comps submenus, masks, Color Label and Role, Group and Ungroup, Merge and Flatten, Copy Layers and Paste Layers, and quick export.
- Lock transparency, pixels, position or all, for every selected layer at once.

## Layer menu

- **Layer > New:** Layer..., Layer via Copy (Ctrl+J), Layer via Cut (Shift+Ctrl+J), Layer from Background..., Group from Layers..., Artboard..., Frame from Layers.
- **Layer > Layer Style:** Blending Options and each effect (Drop Shadow, Inner Shadow, Outer and Inner Glow, Bevel and Emboss, Satin, Color, Gradient and Pattern Overlay, Stroke), Global Light, Create Layers, Hide All Effects, Scale Effects.
- **Bevel and Emboss > Lighting:** Edges only shades the slopes and leaves a flat face as it is. Whole surface puts the light on the entire shape through the Gloss Contour, its flat face too, the way .psd files are drawn; Ring - Wide is the arch those files call Ring.
- **Layer > Layer Mask:** Reveal All, Hide All, Reveal Selection, Hide Selection, From Transparency, Delete, Apply, Invert. Layer > Vector Mask does the same from a path. Layer > Mask All Objects adds a masked folder per object it finds.
- **Layer > Arrange** (Bring to Front, Bring Forward, Send Backward, Send to Back, Reverse), **Align** and **Distribute** (on the selected layers), **Combine Shapes**, **Flip**.
- **Merge, Merge Visible, Stamp Visible** (Alt+Shift+Ctrl+E), **Flatten Image**.
- **Layer > Rasterize** turns type, shapes, fill content, smart objects, vector masks or styles into pixels, for the selected layers or all.
- **Layer > Matting:** Color Decontaminate, Defringe, Remove Black Matte, Remove White Matte, for cut-out edges.
- **Layer > Color Match...** matches a layer's colors to what is beneath it with a clipped Curves layer.

## Transform

- With the Move tool (V), the transform box goes round the layer's visible pixels. Drag a handle to scale, outside the box to rotate. Enter applies, Esc cancels.
- **Edit > Transform:** Again, Scale, Rotate, Skew, Distort, Perspective, Numeric, Warp (with splits), Rotate 180° and the 90° turns, Flip Horizontal and Vertical.
- **Edit > Perspective Warp** fits planes to surfaces and then moves their corners; **Edit > Puppet Warp** bends a layer with pins.
- **Edit > Auto-Align Layers** and **Auto-Blend Layers** line up exposures or focus stacks.

## Selecting

| Tool or command | What it selects |
| --- | --- |
| Marquee (M) | Rectangle, ellipse, single row or column |
| Lasso (L) | Freehand, polygonal or magnetic outline |
| Quick Selection, Object Selection, Magic Wand (W) | By painting, by object (hover to see it), or by color |
| Selection Brush | Paint the selection directly |
| Select > Subject, Sky | The main subject; the sky (its model downloads once, 176 MB) |
| Select > Color Range... | By color or tone |
| Select > Focus Area..., Select by Depth... | What is in focus; a band of depth |
| Select > All, Deselect, Reselect, Inverse | Ctrl+A, Ctrl+D, the last selection, Shift+Ctrl+I |

Change a selection with **Select > Modify** (Expand, Contract, Feather, Border, Smooth), **Grow** and **Similar**, **Transform Selection**, or **Edit in Quick Mask Mode** (Q). **Select and Mask...** (Alt+Ctrl+R) refines an edge such as hair.

**Save Selection...** keeps a selection in the document as an alpha channel; **Load Selection...** brings it back, or loads a layer's transparency or mask. The Channels panel lists alpha channels below the color channels.

**Find Layers...** (Alt+Shift+Ctrl+F) selects layers by name, and **Isolate Layers** shows only the selected ones.

## Fill and stroke

- **Edit > Fill > Fill...** (Shift+F5) fills with a color, a pattern or history; Alt+Backspace fills with the foreground color, Ctrl+Backspace with the background.
- **Edit > Stroke...** draws a band along the selection's edge, inside, centered or outside.
- **Edit > Paste Special:** Paste in Place, Paste Into (a new layer shown only inside the selection), Paste Outside.

## Related

[[Manual-Painting-and-Retouching]] · [[Manual-Type-and-Shapes]] · [[Keyboard-Shortcuts]]
