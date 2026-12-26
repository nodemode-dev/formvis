# Command map

Generated from the window's command catalogue (1703 commands: 8 action, 1172 command, 470 option, 53 tool) by `./formvis agents sync`; do not edit by hand.

Every command is registered in `frontend/src/app.ts` (hand-written), `frontend/src/automation/catalogue.ts` (`tool.select.*`, `tool.options.*` and the seven actions) or by a plug-in; its words are in `frontend/src/automation/command-meta.ts`. A command with no words is reported missing and `./formvis counts --commands --check` fails.

| Group | Commands | Harness sub-skill | First ids |
| --- | --- | --- | --- |
| Edit | 108 | `command-author` | `apply-edit`, `auto-align-layers`, `auto-blend-layers`, `cancel-edit` |
| Extensions | 3 | `command-author` | `extensions-manage`, `extensions-panel`, `extensions-reload` |
| File | 102 | `io-formats` | `action-options`, `assemble-tiles`, `batch`, `clear-recent` |
| Filter | 142 | `filter-library` | `bump-map`, `filter-addNoise`, `filter-average`, `filter-blur` |
| Generate | 8 | `command-author` | `boxes-clear`, `boxes-copy`, `boxes-from-selection`, `boxes-tool` |
| Help | 5 | `command-author` | `copy-frame-trace`, `frame-trace`, `help-github`, `report-issue` |
| Image | 122 | `engine-builder` | `adj-addNoise`, `adj-blackWhite`, `adj-brightnessContrast`, `adj-channelMixer` |
| Layer | 287 | `engine-builder` | `add-filter-mask`, `add-mask`, `add-mask-hide`, `ai-label-add` |
| Paint | 1 | `brush-engine` | `paint.stroke` |
| Paths | 12 | `tool-builder` | `clipping-path`, `delete-path`, `fill-path`, `fill-path-dialog` |
| Select | 47 | `engine-builder` | `auto-select-sample-all`, `border`, `channel-down`, `channel-options` |
| Tool options | 470 | `tool-builder` | `tool.options.artHistory.hardness`, `tool.options.artHistory.maskPaint`, `tool.options.artHistory.opacity`, `tool.options.artHistory.pressureCurve` |
| Tools | 53 | `tool-builder` | `tool.select.artHistory`, `tool.select.artboard`, `tool.select.backgroundEraser`, `tool.select.boxes` |
| Type | 68 | `tool-builder` | `add-font-files`, `add-web-font`, `character-styles`, `check-spelling` |
| View | 101 | `ui-builder` | `actual`, `canvas-scrollbars`, `clear-artboard-guides`, `clear-guides` |
| Window | 174 | `ui-builder` | `about`, `action-stop`, `actions`, `agent.chat` |

## Id families

`tool` 525, `filter` 134, `new` 63, `layer` 40, `theme` 40, `type` 39, `panel` 38, `adj` 33, `export` 31, `select` 22, `prefs` 16, `show` 16, `stack` 14, `transform` 14, `proof` 13, `toggle` 13, `agent` 12, `arrange` 12, `delete` 12, `depth` 12, `video` 12, `mask` 11, `pick` 11, `style` 11, `mode` 10, `par` 10, `save` 10, `copy` 9, `measure` 9, `rasterize` 9, `smart` 9, `distribute` 8, `edit` 8, `fill` 8, `snap` 8, `clear` 7, `convert` 7, `load` 7, `paste` 7, `vmask` 7
