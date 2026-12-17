# Manual: Adjustments, Filters and Relight

Changing tone and color, applying filters, and relighting a photo. Back to [[User-Manual]].

## Adjustment layers

**Layer > New Adjustment Layer** adds a layer that changes everything below it without touching the pixels. The new layer opens in the **Properties** panel, where every change is live and a run of changes is one undo step. Hide or delete it at any time to go back.

The adjustments: Levels, Curves, Hue/Saturation, Exposure, Brightness/Contrast, Vibrance, Color Balance, Black & White, Photo Filter, Channel Mixer, Invert, Posterize, Threshold, Selective Color, Gradient Map, Color Lookup (built-in looks, or a `.cube`, `.3dl` or `.look` file), Develop (tone, color and detail with a vignette), Clarity, Dehaze, Texture, Light, Grain (presets ISO 100 to ISO 3200), Split Toning, Halation and Glow.

- Image > Adjustments opens the same adjustments as dialogs that change the pixels of the current layer (Levels Ctrl+L, Curves Ctrl+M, Hue/Saturation Ctrl+U).
- Image > Auto Tone, Auto Contrast and Auto Color set Levels from the layer's own histogram. Image > Adjustments also has Desaturate, Replace Color... and Equalize.
- Layer > New Film Layer adds a Light Leak or a Frame; Layer > Film Pack applies film looks.
- PSD has no matching layer for Develop, Clarity, Dehaze, Texture and Light, so a PSD export leaves them out.

## Filters

| Menu | What is there |
| --- | --- |
| Filter > Last Filter, Convert for Smart Filters | Repeat the last filter; make the layer a smart object so filters stay editable |
| Filter > Filter Gallery | The artistic filters with a live preview |
| Filter > Develop | Raw-style development: tone, curve, mixer, grading, lens, geometry |
| Filter > Adaptive Wide Angle... (Alt+Shift+Ctrl+A) | Straighten a wide or fisheye picture: click points along lines that should be straight, then Fit to lines |
| Filter > Lens Correction | Distortion, vignette and chromatic aberration |
| Filter > Liquify... and Vanishing Point... | See [[Manual-Painting-and-Retouching]] |
| Filter > Neural Filters... | Harmonize, Skin Smoothing, Depth Blur, Colorize, Style Transfer, JPEG Artifacts Removal, Super Zoom (8-bit RGB layers for now) |
| Blur, Blur Gallery | Average, Gaussian, Lens, Motion, Radial and Surface Blur; Field, Iris, Tilt-Shift, Path and Spin Blur |
| Distort, Noise, Pixelate, Render, Sharpen, Stylize, Video, Other | The classic filter groups (Sharpen has Smart Sharpen, Shake Reduction and Unsharp Mask) |
| Filter > 3D | Normal map, bump map, height from normal |
| Filter > Plug-ins (WebAssembly) | WebAssembly filter plug-ins you install |
| Filter > Remove Background | Cuts the subject out (Remove Background (Lightweight) needs no model) |

On a smart object, filters stay editable as Smart Filters, with a filter mask.

Depth Blur needs Depth Anything V2 Small (about 99 MB), Colorize needs DDColor-tiny (about 135 MB) and Style Transfer its style models (about 34 MB); each downloads from Preferences > Plugins > Local models.

## Image size and canvas

- **Image > Image Size...** (Alt+Ctrl+I) resamples; **Canvas Size...** (Alt+Ctrl+C) adds or trims canvas.
- **Image > Image Rotation:** 180°, 90° either way (no resampling), Arbitrary..., Flip Canvas.
- **Image > Crop** cuts to the selection; **Trim...** and **Reveal All**; **Duplicate...** copies the document to a new tab.
- **File > Automate > Fit Image...** fits within a width and height.

## Relight

Relight lights a photo with virtual lights on this computer, with no credits and no cloud. It adds a Relight layer above the active layer; the original layers are not touched. It works on 8-bit RGB documents.

1. Generate > Relight Layer... (or Filter > Relight..., or the Relight tool).
2. In Relight Properties, pick a Look (Soft Key, Rembrandt, Split, Rim, Butterfly, Golden Hour, Window Blinds, Window, Candlelight, Neon Club, Moonlight, Light Strip, Dappled Shade, Ring Light), or add lights (up to eight) with Add Light.
3. Each light has a Type (Point, Spot, Sun, Area, Strip, Ring), a Temperature or Color, Intensity, Softness, Diffusion and Close to Far. Pattern casts it through a gobo (Blinds, Light Strip, Window, Leaves, Caustics, Lattice, Arch, Dapple, Circle).
4. On the canvas, drag a light's round handle to move it and its small target to aim it. Arrow keys move the selected light, Tab picks the next, H hides the handles.
5. Done (Enter) renders the layer; Cancel (Esc) leaves things as they were. Layer > Edit Lighting... reopens it.

For real shadows and light that follows the shapes in the photo, download Depth Anything V2 Small (Preferences > Plugins > Local models, about 99 MB); without it the light falls on a flat picture and the panel says so. The + tile after the Looks saves your own Look. Filter > Render > Relight with fal... is a separate, cloud relight that needs a fal key and costs credits.

## Related

[[Manual-Color-and-Modes]] · [[Manual-Generative-AI]] · [[Manual-Layers-and-Selections]]
