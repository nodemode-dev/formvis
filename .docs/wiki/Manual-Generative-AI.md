# Manual: Generative Tools, Local Models and ComfyUI

Making and changing pictures from a prompt, on fal, on your own computer, or through ComfyUI. Everything is in the **Generate** menu and the Generate Panel. Back to [[User-Manual]].

## The commands

| Command | What it does |
| --- | --- |
| Generate > Generate Image... | A picture from a prompt alone, as a new layer at the document's size |
| Generate > Generative Fill... (also in Edit) | Paints the selection from a prompt; an empty prompt removes what the selection covers |
| Generate > Generative Expand... | Grows the canvas and fills the new border |
| Generate > Remove / Repair, Selection-Aware Fill..., Remove Wires and Cables | Removal without a prompt |
| Generate > Remove Background | Cuts the subject out |
| Generate > Upscale 2x..., Upscale 4x... | Enlarges the picture (also Image > Upscale) |
| Generate > Compute Depth Map, Depth Map | A depth map of the picture, and tools to edit it |
| Generate > Boxes Tool | Mark regions to guide a generation |
| Generate > Relight Layer... | Virtual lights ([[Manual-Adjustments-and-Filters]]) |
| Generate > Run ComfyUI Workflow..., Guided Comfy Task..., Check the FormBridge Pack, Send to ComfyUI... | ComfyUI (below) |
| Generate > Send to NodeMode... | Sends to NodeMode |

The result of a fill or an upscale is a new layer, masked to the selection, as one undo step.

## Where the models run

| Where | What you need | What it offers |
| --- | --- | --- |
| fal (cloud) | A fal API key, pasted once in the Generate Image dialog (or the `FAL_KEY` environment variable) | FLUX and the other fal models for Generate Image, Generative Fill, Expand and Upscale. Costs money; FormVis asks first |
| This computer, no key | Models downloaded from Preferences > Plugins > Local models | LaMa (about 208 MB) fills and expands from the surroundings with no prompt; Real-ESRGAN (about 67 MB) upscales; Krea 2 Turbo and FLUX.2 [klein] 4B generate from a prompt |
| Your ComfyUI | ComfyUI running, its address in Preferences > Plugins | Your own workflows, and the guided tasks of the FormBridge pack |

Generate Image, Generative Fill and Upscale open on fal when it has a key and on a local model when it has none; a model you choose stays chosen. Krea 2 Turbo and FLUX.2 [klein] are large (up to about 18 GB) and want a recent Mac with Apple silicon or a PC with an NVIDIA graphics card. Each model's license is shown for you to accept before it downloads, and Krea 2's notice is shown with each of its pictures.

Keys are kept in your system's password store (Keychain on a Mac, Credential Manager on Windows, the Secret Service on Linux) and are never shown. On Android they are sealed with a key held by Android's Keystore.

## Prompt help

**Improve**, beside the prompt, rewrites it through the language model set in Preferences > Plugins > Prompts, following a template you can edit; **Restore** puts yours back. When the model can read pictures, Improve also sees the area and each reference.

## ComfyUI

1. Set ComfyUI's address in Preferences > Plugins (http://127.0.0.1:8188 by default).
2. In ComfyUI, save your workflow with Export (API).
3. File > Run ComfyUI Workflow... runs it on your picture and brings the results back as layers, masked to the selection if you sent one.

How a workflow is filled: the first Load Image takes the picture; the first Load Image (as Mask) takes the selection; a text node titled "formvis prompt" takes the prompt; Load Image nodes titled "formvis reference" (then "formvis reference 1", "2" and on) take reference layers. File > Send to ComfyUI... puts the image, a layer, the selection or every layer into ComfyUI's input folder.

## Guided tasks (the FormBridge pack)

Guided tasks run ready-made ComfyUI graphs with no workflow to build. They need the Comfy-FormBridge-Suite pack in ComfyUI's `custom_nodes` folder; they cost nothing and need no key.

1. Generate > Check the FormBridge Pack says whether the pack answers, which versions it found and on what device.
2. Generate > Guided Comfy Task... opens the dialog. **Still tasks:** Erase, Add, Relight, Upscale, Find an object, Describe the picture. **Video tasks** (with a video layer chosen): Animate, Fluid shot, Clean and the rest; a video task sends at most 257 frames.
3. The dialog checks what the chosen task needs and names anything missing (a node pack, nodes, or a model with its file name, size, source and folder). A task that is not ready shows "(not ready)".
4. Run it. A progress bar and preview show the work; Cancel (Esc) stops it in ComfyUI. Retry with another seed runs it again fresh.

SDR to HDR video is not offered in FormVis.

## NodeMode

File > Send to NodeMode... sends the image, a layer, the selection or every layer to NodeMode (address in Preferences > Plugins, http://localhost:8000 by default). Embedded in NodeMode, FormVis sends to the NodeMode around it.

## On Android

The local models need ONNX Runtime or other packages with no Android build: on Android they say "Not available on Android". fal and ComfyUI by address need no such package, but neither has been tried on a device. See [[Manual-Android-and-Touch]].

## Related

[[Manual-Adjustments-and-Filters]] · [[Manual-Settings]] · [[Manual-Timeline-and-Video]]
