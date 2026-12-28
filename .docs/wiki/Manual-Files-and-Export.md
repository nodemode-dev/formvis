# Manual: Files, Saving and Export

Opening pictures, saving projects, and writing every export format. Back to [[User-Manual]].

## New and open

- **File > New Canvas...** sets the size, resolution, color mode (RGB, Grayscale or Bitmap) and background. File > New from Clipboard starts from what you copied; Generate > New Canvas from Model Preset... starts at a generative model's own size.
- **File > Open Project...** (Ctrl+O) opens FormVis projects (`.fvd`, and `.fmv` from before v1.87.0), PSD and PSB, OpenRaster (`.ora`) and images: PNG, JPEG, WebP, AVIF, GIF, TIFF, HEIC, QOI, TGA, ICO, PBM, PGM, PPM, PAM, DPX, Radiance HDR, OpenEXR, camera raw and more. Dropping files on the window opens them too. File > Open Recent lists the last files.
- **File > Import Images...** (Shift+Ctrl+O) and Import Images from Folder... bring pictures in; Place Embedded... and Place Linked... put one into the current document as a smart object; Place 3D Model... places a `.glb` or `.gltf` model as a rendered layer; Place Vector Artwork... places an `.svg` or a FormPath `.fpth` file as artwork that stays editable ([[Manual-Type-and-Shapes]]).
- **Camera raw.** Opening one RAW file (DNG, CR2, CR3, NEF, ARW and the rest) shows Camera Raw first: a half-size preview, White Balance (As Shot, Auto or Daylight), Temperature and Tint, and 8 or 16 bits per channel. The curve, mixer, grading, lens and geometry controls are in Filter > Develop afterwards. Several RAW files opened at once use the defaults (Preferences > Camera Raw Defaults).
- **Very large pictures** (over 30,000 pixels a side or 100 megapixels, up to 65,535 a side) open as a reduced copy, a region at full size, or tiles at full size, each tile its own document. File > Export > Assemble Tiles... puts edited tiles back together as one PNG. The dialog says how much memory opening needs.

## Saving

| Command | What it does |
| --- | --- |
| File > Save (Ctrl+S) | Keeps everything editable in a `.fvd` project: layers, masks, adjustments, text, paths and history snapshots, with a thumbnail for Home |
| File > Save As... (Shift+Ctrl+S) | Saves under a new name or place |
| File > Save a Copy... (Alt+Ctrl+S) | Puts a one-layer copy in the library under another name, leaving your document as it was |
| File > Revert | Goes back to the last save, as one step that Undo takes back (F12 in the desktop app) |
| File > Earlier States... | Earlier saved states of the document |
| File > Download Project File, Package... | The project as one file to keep or send, with what it links to |
| File > Close Tab, Close All, Close Others | Asks about each document with unsaved changes; Apply to All answers for the rest |

Where a save goes:
- **Desktop app:** Save writes back to the document's own file. Save As, the first save of a new document and every export ask where, in the system's save panel.
- **Browser:** projects go to the library and exports download.
- **Android:** every save and export goes through Android's create-document sheet (ACTION_CREATE_DOCUMENT): pick the folder or cloud provider, and the file is written there. See [[Manual-Android-and-Touch]].

Documents open when FormVis closes reopen at the next start, saved or not, in their tab order (Preferences > File Handling). With that off, only unsaved work is kept and FormVis offers to recover it after a crash. The library can live in any folder, a synced one included; if a project changed elsewhere since you opened it, saving keeps that version and saves yours beside it as a conflict copy.

## Export

- **File > Export > Export As...** (Alt+Shift+Ctrl+W) chooses the format (PNG, JPEG, WebP, AVIF, TIFF, DPX, QOI, PNM, TGA, ICO, PDF), the quality, the color profile and the size (a Scale in percent, Fit Within a width and height, or a Frame of exactly that size), the Canvas Size and the Metadata (Document File Info, None, or Copyright and Contact Info). Sizes writes several scales at once, each with its own file name suffix. Settings can be saved as presets.
- **File > Export > Quick Export** and **Export PNG** (Shift+Ctrl+E) write at once; Export JPEG... (Alt+Shift+Ctrl+S) asks only for the quality.
- **Save for Web (Legacy)...** compares 2-Up or 4-Up variants with their file sizes; PNG-8 is a true indexed PNG. With slices (Slice tool, C) each slice is its own file.
- **Layered files:** Export PSD..., Export PSB (Large Document)..., Export OpenRaster.... PSD files keep layers, masks, groups, artboards, and text in a shape as area type. Adjustment layers have no OpenRaster form and are left out, said so.
- **HDR:** Radiance HDR, OpenEXR (with a choice of compression) and 32-bit TIFF.
- **Video and animation:** Export GIF..., Video (MP4)..., Render Video... ([[Manual-Timeline-and-Video]]).
- **Layers to Files...** writes each layer as its own image (PNG, JPEG, WebP, TIFF or PSD); Artboards to Files... does the same per artboard, and Artboards to PDF... (find it with Edit > Search) writes one PDF with a page per artboard. Image Assets on Save regenerates the files named by layers (a layer called `logo.png`) each time you save.
- **AI label:** Layer > EU AI Label marks a picture as Made with AI or Edited with AI, written into PNG, JPEG and WebP as IPTC's Digital Source Type. AVIF, TIFF and PDF do not carry it yet.

Limits: AVIF, PDF, DPX, QOI, PNM, TGA and ICO carry no metadata; Include ICC Profile is shown for Artboards to PDF but not yet written; QOI, TGA and ICO hold 8 bits, so a deeper document is written at 8 bits, said so.

## File Info

**File > File Info...** (Alt+Shift+Ctrl+I) holds the document's metadata: Document Title, Author, Author Title, Description, Rating, Description Writer, Keywords, Copyright Status, Copyright Notice and Copyright Info URL, plus the camera's Exif record read only. The fields are saved in the project and written as XMP into PNG, JPEG, TIFF, WebP and PSD.

## Automate and scripts

- **File > Automate:** Actions... (record and play steps), Batch... (an action over a folder), Create Droplet... (a small file to drop pictures on), Fit Image..., Contact Sheet II..., Crop and Straighten Photos, Photomerge..., Merge to HDR..., Lens Correction... and Conditional Mode Change.... Load Actions... reads `.atn` files.
- **File > Scripts:** Delete All Empty Layers, Flatten All Layer Effects, Flatten All Masks (each one undoable step), Image Processor..., Script Events Manager..., Load Files into Stack... and Statistics....

## Drawings (.cdr and .cmx)

Open, Import Images, Place Embedded and dropping a file read `.cdr` and `.cmx` drawings (formvis does not write them). You choose the pages when there are several, and whether each comes in as a smart layer, as editable shape layers or as pixels. The first time, formvis offers to install the drawing reader.

## Sending to other apps

File > Send To hands the document to another Form app on this computer; the layer menu's Send To hands over the active layer. That app asks before opening it. Work another app sends here waits in a notice with Open, Place as Layer and Decline (File > Work from Other Form Apps shows it again), and Send Back returns it. Work that comes back can replace the layer or document it left from, as one undo step. A vector artwork layer goes to FormPath as its whole drawing and comes back as vector artwork ([[Manual-Type-and-Shapes]]).

File > Send to NodeMode... and Send to ComfyUI... put the image, a layer, the selection or every layer in the other app ([[Manual-Generative-AI]]). File > Print... (Ctrl+P) prints.

## Related

[[Manual-Color-and-Modes]] · [[Project-Format]] · [[Manual-Timeline-and-Video]]
