# Manual: Color, Modes and Bit Depth

Color profiles, proofing, CMYK and Lab documents, and 16-bit and 32-bit work. Back to [[User-Manual]].

## Profiles

- A document is sRGB unless it has its own profile.
- **Edit > Assign Profile...** gives it a profile (Display P3, Adobe RGB, or an RGB profile on this computer) without changing its numbers.
- **Edit > Convert to Profile...** changes the numbers so the colors look the same in the new profile, with a rendering intent and black point compensation. It lists RGB, CMYK, Gray and Lab destinations.
- **Edit > Profile Info...** shows the document's profile. The profile is saved with the project and embedded when you export.
- Opening an image with a profile other than sRGB converts it to sRGB and says so; Preferences > File Handling can keep the embedded profile instead, or ask each time.

## Color Settings

**Edit > Color Settings...** (Shift+Ctrl+K, Shift+Cmd+K on a Mac) chooses the working RGB, CMYK and Gray profiles; what to do when a file's profile differs (Preserve, Convert to the working profile, or Off); the rendering intent, black point compensation and dither used by conversions. It shows LittleCMS as the color engine and reads out the chosen CMYK profile's total ink limit and black generation. Settings can be saved as presets.

## Proofing

1. View > Proof Setup chooses a device to simulate (a press or printer profile, a single ink, or color-blindness views); Load Profile adds a `.icc` or `.icm` file.
2. View > Proof Colors shows the picture as that device would print it.
3. View > Gamut Warning (Shift+Ctrl+Y) grays out colors it cannot print.

Neither changes the document.

## Modes

**Image > Mode:** Bitmap..., Grayscale, Duotone..., Indexed Color..., Multichannel, RGB Color, CMYK Color..., Lab Color, then Split Channels, Merge Channels... and 8, 16 or 32 Bits/Channel.

### CMYK

- Image > Mode > CMYK Color... turns an 8-bit RGB document into CMYK ink through a profile (the shipped FOGRA39L Coated, or one loaded in Proof Setup). The tab reads CMYK/8.
- CMYK JPEG and TIFF files open as CMYK documents. Export TIFF and JPEG from a CMYK document write CMYK with the profile embedded; PNG, WebP and the others export the sRGB rendition you see.
- The Channels panel lists CMYK, Cyan, Magenta, Yellow and Black. Click one ink and the Brush, Pencil and Eraser paint that ink alone (a K-only black in one stroke).
- Text set at K 100 stays K-only; layer styles draw in ink too.

### Lab

Image > Mode > Lab Color turns an 8-bit RGB document into CIE Lab; RGB Color turns it back exactly. The Channels panel shows Lab, Lightness, a and b, and Export TIFF writes a Lab TIFF.

### 16-bit

A 16-bit PNG or TIFF opens as a 16-bit document, and Image > Mode > 16 Bits/Channel turns an RGB document into one. Levels, Curves and Exposure layers, moving, Flip Canvas, Canvas Size, Crop, Trim, Image Size, Gaussian Blur, Unsharp Mask, Add Noise and the Brush, Pencil and Eraser keep 16 bits. What cannot keep 16 bits yet is unavailable rather than dropping to 8 bits quietly; Image > Mode > 8 Bits/Channel makes it available.

### 32-bit (HDR)

- File > Automate > Merge to HDR... merges exposures into a 32-bit document; Radiance HDR, OpenEXR and 32-bit TIFF open as 32-bit documents.
- Pixels are linear light and may be brighter than white; the canvas shows white and above as white (View > 32-bit Preview Options adjusts the view).
- Going down to 16 or 8 bits asks for HDR Toning (Exposure and Gamma).
- Export Radiance HDR, OpenEXR or 32-bit TIFF to keep the full range.

## Related

[[Manual-Files-and-Export]] · [[Colour]]
