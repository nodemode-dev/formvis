# Manual: the Workspace

How the FormVis window is laid out and how to arrange it. Back to [[User-Manual]].

## The parts of the window

| Part | Where | What it does |
| --- | --- | --- |
| Menu bar | Top (on a Mac, the system menu bar) | File, Edit, Image, Layer, Select, Filter, Generate, View, Plugins, Extensions, Window, Help |
| Options bar | Under the menus | The options of the tool you are using |
| Tool rail | Left | Every tool; tools that share a slot open from a flyout (press and hold, or right-click) |
| Document tabs | Above the canvas | One tab per open document; right-click a tab for Close Tab, Close Others, Close Tabs to the Right, Close All, Pin Tab, Reopen Closed Tab |
| Canvas | Middle | Your picture, on a pasteboard |
| Task bar | Under the canvas | Quick actions for the moment (Generate, Select Subject and the rest) |
| Panels | Right, in docked columns | Layers, Properties, History, Brushes, Swatches, Paths, Channels, Navigator and more |
| Status bar | Bottom | Zoom, document size, memory and messages |

## Tools

The rail holds the selection tools (Move and Artboard, Marquee, Lasso, Quick Selection, Object Selection, Magic Wand, Selection Brush), Crop, Frame and Slice, the measuring tools (Eyedropper, Color Sampler, Ruler, Note, Count), the healing tools (Spot Healing, Healing Brush, Patch, Content-Aware Move, Red Eye) and Remove, the brushes (Brush, Pencil, Color Replacement, Mixer Brush), Clone Stamp and Pattern Stamp, History and Art History Brush, the erasers (Eraser, Background Eraser, Magic Eraser), Gradient and Paint Bucket, the Smear tool (Blur, Sharpen, Smudge), Dodge, Burn and Sponge, the Pen tools (Pen, Freeform, Curvature, Convert Point) and Path and Direct Selection, Type, the shape tools, Markup, Relight, Boxes, Hand, Rotate View and Zoom. Each tool's letter is on [[Keyboard-Shortcuts]]; pressing it again with Shift steps through the tools in that slot.

**Edit > Toolbar...** arranges the rail: drag a tool into another group or into Extra Tools to hide it, and drag groups to reorder them. Restore Defaults puts the standard layout back; Clear Tools moves everything into Extra Tools. The layout survives a restart.

## Panels

- Drag a panel's tab to move it into another group or a new one. **Window** lists every panel; **Window > Reset Panels** puts them back.
- Docked but hidden until opened: Clone Source, Adjustments, Notes, Histogram. Also in Window: Gradients, Patterns and Shapes (one click picks a preset), Styles, Character Styles, Layer Comps, Measurement Log, Modifier Keys, Reference, Timeline, Jobs. Glyphs and Tool Presets are dialogs.
- **Window > Show or Hide Panels** (Tab) hides every panel; Shift+Tab hides only the side panels.
- **Workspaces** (Window) save a panel arrangement for a kind of work, with a lock so it is not changed by accident. Window > New Workspace... saves one; Pixel Art Workspace is built in.

## Home

Home has a navigation column: Start, Recent, Projects, Outputs, Create, Preferences, Help. Start offers Open, New document, a drop zone, your recent files and new document sizes. The brand mark at the top left opens Home at any time. Preferences > General > Show Home Screen at Launch (on by default) and Show Home screen when the last document closes (off by default) control when it appears.

## Arranging documents

**Window > Arrange**:
1. Consolidate All to Tabs is the normal view.
2. 2-up, 3-up, 4-up and 6-up, and Tile All Vertically or Horizontally, show several documents at once; the current one is live and the others are read-only views. Drag the gutter between tiles to resize them.
3. Match Zoom, Match Location, Match Rotation and Match All copy the current view to the others.
4. New Window for Document opens a second view of the same document; Float in Window and Float All in Windows put views in frames you can move and resize.

A second view or a floating frame pans, zooms and rotates but does not take tool input: paint in the main view. Cascade and Tile are listed but **not built**.

## The view

- View > Zoom In (Ctrl+=), Zoom Out (Ctrl+-), Fit on Screen (Ctrl+0), Actual Pixels (Ctrl+1), Print Size.
- To move the canvas in the window, hold Space and drag with any tool, or drag with the Hand tool, the middle mouse button or two fingers. It rests where you let go, with part of it always in view; Fit on Screen centers it again. A plain drag with the Move tool moves the layer instead, the Background too.
- View > Rulers (Ctrl+R), Grid (Ctrl+'), Guides (Ctrl+;), Snap (Shift+Ctrl+;) and Snap To, and the Show submenu (selection edges, layer edges, smart guides, notes, counts, the brush preview, slices).
- View > Proof Setup and Proof Colors simulate a printer; see [[Manual-Color-and-Modes]].
- View > Screen Mode: standard, with the menu bar, or Full Screen Mode. View > Pasteboard picks the color around the picture.
- Scrolling and zooming keep the picture in view: while it fits it stays centered until you drag it, and zoomed in its edges stop just inside the window. Preferences > Interface > Keep View on Canvas turns this off.
- Click the arrows at the end of a number field to step its value, or hold one to go on stepping; Shift steps ten at a time. The arrow keys do the same while you type in it.

## The task bar

It starts pinned at the bottom center. Drag its grip to pin it somewhere else; in its ••• menu, turn Pin Task Bar off to let it follow the selection, or Reset Task Bar Position. View > Contextual Task Bar hides it.

## Notices

Nothing floats over the picture. Notices sit in the bottom corner, let clicks through and fade when the pointer comes near; Window > Notices... lists earlier ones.

## Related

[[Manual-Settings]] · [[Keyboard-Shortcuts]] · [[Manual-Android-and-Touch]]
