# Manual: Preferences, Themes and Languages

Everything you can set, and where. **Edit > Preferences > Preferences...** (Ctrl+comma, Cmd+comma on a Mac) opens the dialog; each section is also its own item in Edit > Preferences. Back to [[User-Manual]].

Settings stick: every tool's options and the last values of the dialogs are kept across restarts. **General > Reset > Reset All Preferences...** puts everything back to how FormVis comes; your documents and library stay.

## The sections

| Section | Groups in it | Notable settings |
| --- | --- | --- |
| General | Startup, Behavior, Resampling, Clipboard and Transform, Settings Storage, Reset | Show Home screen at launch; Show Home screen when the last document closes; What's New after an update; Image Interpolation; Add to the applications menu (Linux AppImage) |
| Interface | Theme, Language, Text and Scale, Motion and Notices, Canvas Appearance | The theme grid, accent, interface language and scale, notice duration, pasteboard color, Keep View on Canvas |
| Performance | Memory, Caches and Redraw, Previews and Rendering, Graphics Processor Settings, Engine | How much memory FormVis may use, the graphics processor (WebGPU, WebGL2 or CPU), the engine |
| Workspace | Panels, Document Windows | Lock panels, narrow options bar, tabs, floating windows |
| Tools | Zoom and Scroll, Pen and Brush, Hints and Shortcuts | Scroll wheel zooms, pen pressure curve, tool tips, When Changing Tools (keep or drop the selection), Show Transform Box |
| History & Cache | History, Snapshots, Log | History States (how many steps), snapshots, the history log |
| File Handling | Opening and Recovery, Saving, Formats, Library | Reopen documents at start; what to do with embedded profiles; lower-case extensions; where the library lives (any folder, a synced one included) |
| Placing Pictures | Placing | Resize Image During Place; place as smart objects |
| Cursors | Painting Cursors | Brush tip outline, crosshair |
| Type | Fonts, Text Editing | Recent fonts listed first |
| Camera Raw Defaults | Dialog, Color, Output and Sharpening | What Camera Raw starts with when a RAW file opens |
| Transparency & Gamut | Transparency, Gamut Warning | Checkerboard size and colors; the gamut warning color |
| Scratch Disks | Working Files | Where large pictures spill to disk, and Clean |
| Units & Rulers | Rulers, Resolution and Columns | Ruler units, default resolution |
| Guides & Grid | Guides, Grid, Slices | Colors and styles |
| Enhanced Controls | Gestures and Sliders | Touch and slider behavior |
| Plugins | Panels and Extensions, Connected Apps, Prompts, Outside Agents, Keys and Models, Updates | NodeMode and ComfyUI addresses (with Check); the language model and prompt templates; Outside agents (Ask, Allowed, Blocked); API keys and where they are stored; Local models to download; the plugins folder; updates |
| Generative | Models and Layers | Default models and how generated layers are made |

## Themes

Preferences > Interface > Theme shows the theme grid: click a theme to use it, right-click to make it a favorite. The grid holds dark and light themes; AMOLED Black is true black for OLED screens. **View > Next Favorite Theme** steps through favorites, **Window > Sync Theme with System** follows the system's light or dark setting, and Window > Darken Interface (Shift+Ctrl+F1) and Lighten Interface (Shift+Ctrl+F2) step the shade. Theme and accent are shared with NodeMode on this device.

## Interface languages

Preferences > Interface > Language chooses from 30 languages: English (the default), Spanish, Mexican Spanish, Brazilian Portuguese, French, Canadian French, German, Italian, Dutch, Danish, Finnish, Norwegian Bokmål, Swedish, Russian, Polish, Czech, Hungarian, Ukrainian, Turkish, Greek, Serbian (Latin script), Simplified and Traditional Chinese, Japanese, Korean, Indonesian, Thai, Vietnamese, Arabic and Hindi (Arabic and Hindi are drafts awaiting a native review). Until you choose, the first start follows the system's languages.

- The interface switches at once, with no restart.
- Your own words (layer and document names, text in type layers) are never translated.
- A string with no translation yet shows in English. The manual, the Help search and the Assistant's replies stay in English.
- View > Right-to-Left Layout mirrors the interface.

## Customizing menus and keys

- **Edit > Menus...** hides or shows menu items.
- **Edit > Keyboard Shortcuts...** (Alt+Shift+Ctrl+K) lists and changes shortcuts.
- **Edit > Toolbar...** arranges the tool rail ([[Manual-Workspace]]).
- **Edit > Presets > Preset Manager...** manages brushes, swatches, gradients, patterns, styles and shapes; Export and Import Presets move them between computers.

## Related

[[Manual-Workspace]] · [[Languages]] · [[Keyboard-Shortcuts]]
