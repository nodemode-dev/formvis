# Manual: Timeline, Animation and Video

Frame animations, the video timeline, keyframes and video export. Video uses FFmpeg. Back to [[User-Manual]].

## FFmpeg

The desktop app downloads its own LGPL FFmpeg on first use when none is installed, and checks every file. An installed FFmpeg, or `FORMVIS_FFMPEG` pointing at one, is used instead. The Android app carries its own FFmpeg. Run from source, FormVis does not download one unless `FORM_FFMPEG_AUTO=1` is set, so install FFmpeg yourself.

## Getting frames in

- **File > Video Frames to Layers...** opens a clip's frames (trimmed with From and To, every Nth if you like) as layers of a new document, with a frame animation in the Timeline.
- **Layer > Video Layers:** New Video Layer from File..., New Blank Video Layer, Insert Blank Frame, Duplicate and Delete Frame, Restore Frame, Replace Footage..., Interpret Footage..., Rasterize Video Layer.

## The Timeline

**Window > Timeline** on a document without a timeline offers a video timeline or a frame animation. **File > Create Video Timeline** puts a timeline under the canvas, a track per layer.

1. Drag on the ruler to move through time; the canvas shows that moment.
2. Drag a clip to move it, or its ends to trim it. Split at Playhead cuts the selected layer's clip in two.
3. The timecode, the frame rate and the length are buttons.
4. Open a track (its arrow) for its keyframe lanes. Turn on a lane's stopwatch, move the playhead and type a value to key it there. Diamonds drag in time; right-click one to hold its value until the next keyframe.
5. With a Position lane's stopwatch on, moving the layer with the Move tool or the arrow keys keys its new place at the playhead.
6. Add Transition fades the selected clip in or out (to transparent, black or white), or cross-fades it with an overlapping clip.

## Export

- **File > Export > Render Video...** writes MP4, GIF or a PNG sequence, all of it or a range, at full, half or quarter size.
- **File > Export > Video (MP4)...** and **Export GIF...** write the whole timeline or animation.

## Agents

Agents connected over MCP can do all of this too (the `timeline_` tools); each change is an ordinary undo step. See [[Manual-Assistant-and-Agents]].

## Related

[[Manual-Files-and-Export]] · [[Manual-Generative-AI]]
