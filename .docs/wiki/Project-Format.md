# Project Format

A project is a zip (`.fvd` since 1.87.0; `.fmv` before that and `.formvis` before 0.90.0 are still read, and saving one writes a `.fvd`; where this page says "saved as `.fmv`" below, read `.fvd`) holding `manifest.json` and an `images/` folder. formvis writes format `com.nodemode.formvis` version 1 and reads that and, since 0.97.0, NodeMode canvasor's `com.nodemode.canvasor` version 1 (`.canvasor`, a zip). Since 1.40.0 it also opens `.comp` projects (a zip, `.comp.zip` or the package folder), which share this layout and name themselves with a reverse-DNS id ending in `.project` at versions 1 to 7; they are recognised by that shape, held to the same validation, and saved as `.fmv`. formvis never writes `.comp`. A canvasor project has the layout below under its own id: layers bottom to top, each transform an origin and a displayed size that may differ from its image's size; it opens through the same reader and saves as `.fmv`. (NodeMode's canvasor plugin also saves `*.canvasor.json`, a different format that formvis does not read.)

| Manifest key | Meaning |
| --- | --- |
| `format`, `version` | Format id and version |
| `colorSpace`, `resolution` | Always `sRGB`; pixels per inch (72 when absent) |
| `documentID`, `width`, `height` | Document id and canvas size in pixels |
| `activeLayerID` | The selected layer |
| `layers` | Bottom-to-top layer records |
| `alphas` | Alpha channels (1.65.1): each `id`, `name` and `file`, a grayscale PNG the canvas's size in `images/` (white selected); absent when there are none |
| `transparentIndex` | The Indexed Color entry whose pixels are clear (2.17.3); absent when there is none |
| `assetsOnSave` | `true` while Image Assets on Save is on (2.17.3) |
| `patterns` | The patterns the layer styles use that are not built in, so the project opens the same elsewhere: each `id`, `name` and `file`, a PNG in `images/`; Pattern Overlay's, from 1.65.2 Bevel & Emboss's Texture's, and from 1.66.0 pattern fill layers' |

| Layer key | Meaning |
| --- | --- |
| `id`, `name`, `isVisible` | Identity and visibility |
| `transform` | `origin` `[x, y]`, `size` `[w, h]`, `rotation` degrees, `flipX`, `flipY`, `sampling` (`Nearest`, `Smooth`, `High quality`) |
| `imageFile` | `images/<id>.png`, absent for folders and adjustments |
| `parentID`, `isGroup` | Folder membership and folder flag |
| `opacity`, `blendMode` | 0 to 1; blend label such as `Multiply` or `Color Dodge` |
| `maskFile`, `maskEnabled`, `maskLinked`, `maskPlacement` | Grayscale mask PNG (white shows), on or off, follows the layer or not, where an unlinked mask sits |
| `maskSourceID` | The layer this one is clipped to |
| `linkID` | Layer > Link Layers (1.65.3): layers with the same value move and transform together; absent is unlinked, and a value no other layer holds links nothing |
| `effects` | The layer style: each effect by name (`dropShadow`, `outerGlow`, `stroke`, `innerShadow`, `innerGlow`, `colorOverlay`, `gradientOverlay`, `patternOverlay`, `satin`, `bevel`), `extra` holding further instances; from 1.65.2 `hidden` (Hide All Effects), Bevel & Emboss's `technique`, `contour` and `texture`, and its `style` `stroke`, which older projects lack and older formvis reads as no flag, Smooth and Inner Bevel; from 2.17.3 also written when every effect in it is switched off; from 2.19.0 Bevel & Emboss's `lighting`, `surface` for Whole surface and absent for Edges only, and the contour `ringWide`, which older formvis reads as Edges only and Linear |
| `adjustment` | Kept verbatim; `kind` is `Hue/Saturation`, `Levels`, `Curves`, `Exposure`, `Gradient Map` or `Grain` |
| `shape` | Shape description, kept verbatim |
| `fillContent` | A fill layer (1.66.0), its pixels as drawn in `imageFile`: `kind` `solid` with `color` `{r, g, b}`; `gradient` with `stops` (each `at` 0 to 1, `color`, `alpha`), `style` (`linear`, `radial`, `angle`, `reflected` or `diamond`), `angle` in degrees, `scale` (1 is 100 percent), `reverse`, `dither`, `align` and `offset` `{x, y}`; or `pattern` with `pattern` (a pattern id), `scale`, `angle`, `link` and `phase` `{x, y}`. Older formvis opens it as a pixel layer |
| `smartOriginal` | The file a smart object was made from: `file` in `images/`, `name` and `mime`. A vector artwork layer's is its SVG |
| `smartArtwork` | A vector artwork layer's drawing: `file`, `images/<id>.artwork.json` (the shared vector library's document, its pictures inside), and `box` `[x, y, w, h]`, the artboard that is the layer. The format stays at version 1: older formvis ignores the key, opens the layer as a smart object and leaves the drawing out when it saves |
| `smartNested`, `smartNestedNames` | A smart object's contents as layers: a manifest of its own whose files stand in the project's `images/` as `<id>.n.<name>`. A name that nesting would make longer than 196 characters is kept as `<id>.nx.<number>` instead (2.17.3), and `smartNestedNames` says which name that stands for |

## Limits

One project holds up to 256 MB of manifest, 10,000,000 values in it, 100,000 pictures, 5 GB in one picture and 10,000 layers (`backend/app/core/config.py`). A save and an open go through the same checks (`parse_manifest`, `check_sizes` and `validate` in `services/project_format.py`), so a project formvis saved opens again, and a save over a limit is refused with the reason before a file is touched. The manifest is written without indentation since 2.17.3; indented ones still open.

## Contract

- Field names and value labels match exactly; never rename them.
- Unknown fields inside `adjustment` and `shape` survive a round trip.
- A reader rejects versions it does not know instead of guessing.
