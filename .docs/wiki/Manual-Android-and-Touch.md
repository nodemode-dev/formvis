# Manual: Touch, Small Screens and Android

Using FormVis with a finger or a pen, on a narrow window, and in the Android app. Back to [[User-Manual]].

The Android app is **in testing**: it is built from the same code as the desktop app, but it has not yet been checked on a physical Android device, and no FormVis APK is in the formai.tools download index yet. Expect rough edges, and report what you find with Help > Copy Error Log.

## Touch and pen

| Gesture | What it does |
| --- | --- |
| Pinch | Zoom |
| Two-finger drag | Pan |
| Two-finger twist | Rotate the view |
| Two-finger tap | Undo |
| Three-finger tap | Redo |
| One finger, or a pen | Works the current tool, with the pen's pressure and tilt |

Preferences > Enhanced Controls > Touch Gestures turns the gestures off; Trackpad Pinch Zoom and Trackpad Rotate Gesture are beside it.

## Small screens

On a phone, or a window under 720 pixels wide, the canvas takes the whole width. The buttons at the right of the title bar slide the tools, the panels or the properties over it; tap the canvas to close them. The menu bar scrolls sideways.

## The Android app

**Requirements:** Android 14 or later on a 64-bit Arm device (`arm64-v8a`), and an up-to-date Android System WebView (an older one shows a message asking you to update it). Tablets, Samsung DeX and Chromebooks come first.

**Install:** download `formvis-<version>-android-arm64.apk` from the formcompiler release when one carries it, open it on the device, and allow installs from that source.

**Layouts:** with a keyboard and mouse on a wide window you get the desktop layout; on a tablet, the same layout at touch sizes; on a phone, the canvas with the side column as icons. Rotating, resizing a DeX or ChromeOS window, or plugging in a keyboard changes the layout without reloading.

### Opening pictures

- Open a picture from Files, Drive, a mail attachment or any app: FormVis is offered for images.
- Share a picture to FormVis from another app.
- File > Open Project... uses Android's file picker.

### Saving and exporting

Every save and export on Android goes through Android's own create-document sheet (ACTION_CREATE_DOCUMENT):
1. Choose File > Save As..., an Export command, or Layers to Files....
2. Android's sheet opens with the file's name filled in.
3. Pick the place: the device, an SD card, or any cloud provider on the device (Drive and the rest).
4. Tap Save. The file is written there.

Share, where offered, sends the file to another app instead. Projects in the library stay in the app's own storage.

### What is not on Android

These say "Not available on Android" when used: the local models (Select Subject, Remove Background, upscaling and the other features that run on this computer's models), panorama merge and raw development, camera raw files, CMYK PSD, multi-part OpenEXR and HEIC pictures. The MCP server for outside agents and the desktop programs in the terminal dock are desktop only.

Video works: the app carries its own FFmpeg.

### Agents on Android

- The Assistant and Chat work with any language model provider set in Preferences > Plugins (OpenCode, OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama by address, LM Studio, or your own).
- With **Termux** installed, the dock's Termux Agents tab can start Claude Code, Codex, OpenCode or Grok Build inside Termux. Give FormVis Termux's Run commands permission and add `allow-external-apps=true` to `~/.termux/termux.properties`; the tab names whichever step is missing.
- API keys are sealed on the device with a key kept in Android's Keystore.

## Related

[[Manual-Workspace]] · [[Manual-Files-and-Export]] · [[Android]]
