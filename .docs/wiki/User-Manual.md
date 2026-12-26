# User Manual

This is the FormVis user manual: what the app does and how to use it, written for the person editing pictures rather than for a developer. FormVis is a layered image editor. It runs as a desktop app on macOS, Windows and Linux, in a browser, and (in testing) on Android, with an engine on your own computer for the work a browser cannot do alone.

The full reference manual is `docs/MANUAL.md` in the repository. It is also inside the app: **Help > formvis Help** (F1) opens it with a search box, and you can ask it questions. These wiki pages follow that manual, area by area, and are checked against the menus in the code.

## The menus

| Menu | What is in it | Page |
| --- | --- | --- |
| File | New Canvas, Open Project, Open Recent, Save, Save As, Save a Copy, Revert, Export, Automate, Scripts, File Info, Send To, Send Back, Work from Other Form Apps, Send to NodeMode, Send to ComfyUI, Print, Close | [[Manual-Files-and-Export]] |
| Edit | Undo and Redo, Cut, Copy, Paste, Fill, Stroke, Selection-Aware Fill, Generative Fill, Transform, Perspective and Puppet Warp, Presets, color profiles, Color Settings, Toolbar, Menus, Keyboard Shortcuts, Preferences | [[Manual-Layers-and-Selections]], [[Manual-Settings]] |
| Image | Adjustments, Mode, Image Size, Canvas Size, Image Rotation, Crop, Trim, Duplicate, Upscale, Analysis | [[Manual-Adjustments-and-Filters]], [[Manual-Color-and-Modes]] |
| Layer | New, fill and adjustment layers, Layer Style, Smart Objects, Rasterize, Type, Shape, Layer Mask, Arrange, Align, Merge, Flatten, Matting | [[Manual-Layers-and-Selections]], [[Manual-Type-and-Shapes]] |
| Select | All, Deselect, Inverse, Subject, Sky, Color Range, Focus Area, Select and Mask, Modify, Save and Load Selection | [[Manual-Layers-and-Selections]] |
| Filter | Filter Gallery, Develop, Liquify, Vanishing Point, Neural Filters, the Blur, Distort, Noise, Render, Sharpen and Stylize groups, Remove Background | [[Manual-Adjustments-and-Filters]] |
| Generate | Generate Panel, Generate Image, Generative Fill and Expand, Remove / Repair, Upscale, Depth Map, Relight Layer, ComfyUI and Guided Comfy Task | [[Manual-Generative-AI]] |
| View | Proof Setup and Proof Colors, zoom, rulers, grid, guides, snapping, Show, Screen Mode, Pasteboard | [[Manual-Workspace]] |
| Plugins, Extensions | Manage Plugins, and the commands extensions add | [[Manual-Assistant-and-Agents]] |
| Window | Arrange, Assistant, Claude Code, Chat with Claude, Agent Connect, Terminal, Script Console, every panel, workspaces | [[Manual-Workspace]], [[Manual-Assistant-and-Agents]] |
| Help | formvis Help, What's New, Demos, Keyboard Shortcuts, Copy Error Log, Check for Updates, System Info, About FormVis | this page |

**Edit > Search** (Ctrl+K, Cmd+K on a Mac) finds any command or tool from a few letters of its name and shows where it sits in the menus.

## Pages of this manual

- [[Manual-Workspace]]: the tool rail, the options bar, panels, Home, arranging documents, the view
- [[Manual-Files-and-Export]]: opening, saving, projects, every export format, File Info, automation
- [[Manual-Layers-and-Selections]]: layers, masks, styles, transforms and every way to select
- [[Manual-Painting-and-Retouching]]: brushes, healing, cloning, Liquify, Selection-Aware Fill
- [[Manual-Type-and-Shapes]]: type, Text in Shape, shapes, the Pen and paths, artboards, markup
- [[Manual-Adjustments-and-Filters]]: adjustment layers, filters, Neural Filters, Relight
- [[Manual-Color-and-Modes]]: color management, CMYK, Lab, 16-bit and 32-bit documents
- [[Manual-Generative-AI]]: Generate Image, Generative Fill, local models, ComfyUI, guided tasks
- [[Manual-Timeline-and-Video]]: the video timeline, frame animation and video export
- [[Manual-Assistant-and-Agents]]: the Assistant, the terminal dock, outside agents, the command line, plugins and extensions
- [[Manual-Settings]]: every Preferences section, themes and interface languages
- [[Manual-Android-and-Touch]]: touch gestures, small screens and the Android app
- [[Keyboard-Shortcuts]]: every shortcut

## Common tasks

**Open a photo and save your work**
1. File > Open Project... (Ctrl+O), or drop the file on the window.
2. Edit it.
3. File > Save (Ctrl+S). The first save asks where; the file is a `.fvd` project that keeps every layer editable.

**Export a PNG or JPEG**
1. File > Export > Export As... (Alt+Shift+Ctrl+W).
2. Choose the format, the quality and the size, then Export.
3. For a quick PNG at full size, File > Export > Export PNG (Shift+Ctrl+E).

**Cut out a subject**
1. Select > Subject.
2. Select > Select and Mask... (Alt+Ctrl+R) to refine the edge.
3. Layer > Layer Mask > Reveal Selection, or Filter > Remove Background for the whole layer.

**Remove something from a photo**
1. Pick the Remove tool (J) and paint over what should go, or make a selection and choose Edit > Selection-Aware Fill....
2. For a fill from a prompt instead, Edit > Generative Fill... (see [[Manual-Generative-AI]]).

**Brighten a photo without changing its pixels**
1. Layer > New Adjustment Layer > Levels... (or Curves..., Exposure...).
2. Change it live in the Properties panel; hide or delete the layer any time to go back.

**Undo**
Ctrl+Z undoes, Shift+Ctrl+Z redoes, and the History panel lists every step.

## The desktop app and the browser

| | Desktop app | Browser |
| --- | --- | --- |
| Save | Writes back to the document's own file; Save As and every export use the system's save panel | Projects go to the library; exports download |
| Menus | macOS: the system menu bar. Windows and Linux: FormVis's own title bar (Linux: View > Use the Desktop's Title Bar for your desktop's) | In the window |
| Shortcuts | Ctrl+N, Ctrl+W, Ctrl+T and Shift+Ctrl+T work as listed | The browser keeps some of them, so FormVis uses Alt+Ctrl+N, Alt+Ctrl+W and Alt+Ctrl+T instead |
| Updates | Help > Check for Updates... | Reload the page |

On a Mac read Cmd for Ctrl and Option for Alt.

## When something goes wrong

- "The formvis engine is offline": the engine is not running. In the desktop app, restart the app; from source, run `./formvis boot`, or `./formvis doctor` to check the installation.
- Help > Copy Error Log copies what went wrong, to paste into a report (Help > Report an Issue...).
- A generative tool that cannot run says why: no key set, the service not answering, or a model's safety filter.
- A language model or ComfyUI that does not answer: check its address with Check in Preferences > Plugins.

More, for developers, on [[Troubleshooting]].
