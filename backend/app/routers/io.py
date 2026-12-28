import io
import json
import os
import re
from pathlib import Path

import numpy as np
from urllib.parse import quote

from fastapi import APIRouter, Body, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import Response

from app.core import config
from app.services import camera_profiles, cin, dpx, drawing as _drawing, fits, imaging, pnm, raw_develop, tga

router = APIRouter(tags=["io"])
#: Every file type the app writes: pictures, projects, video, deep formats, archives, tables, presets and scripts.
EXPORT_TYPES = ("png", "jpg", "jpeg", "webp", "avif", "tif", "tiff", "bmp", "gif", "pdf", "svg", "ai", "eps", "qoi", "tga", "ico", "dpx",
                "pbm", "pgm", "ppm", "pnm", "pam", "exr", "hdr", "pfm", "psd", "psb", "ora", "fvd", "fmv", "formvis", "mp4", "webm", "zip",
                "cube", "3dl", "csp", "look", "lut", "json", "csv", "txt", "atn", "abr", "grd", "aco", "ase", "act", "pat", "csh",
                "asl", "sh", "fits", "wbmp", "xmp", "md")
EXPORT_NAME = re.compile(r"^[^/\\:*?\"<>|\x00-\x1f]{1,160}\.(" + "|".join(EXPORT_TYPES) + r")$", re.IGNORECASE)
#: The ending of a format a plug-in added, which the window names with the file.
PLUGIN_KIND = re.compile(r"[a-z0-9]{1,8}")
EXPORT_FOLDER = re.compile(r"^[^/\\:*?\"<>|\x00-\x1f. ][^/\\:*?\"<>|\x00-\x1f]{0,99}$")


@router.post("/encode")
def encode(file: UploadFile = File(...), format: str = Form(...), quality: int = Form(90), dpi: int = Form(72), icc: UploadFile | None = File(default=None), options: str = Form("")) -> Response:
    try:
        opts = json.loads(options) if options else {}
        if not isinstance(opts, dict):
            raise ValueError
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="The format options must be a JSON object.") from exc
    try:
        data = imaging.encode(file.file.read(), format.lower(), quality, dpi, icc.file.read() if icc else None, opts)
    except imaging.DecodeError as exc:
        raise HTTPException(status_code=415, detail=str(exc)) from exc
    return Response(data, media_type=imaging.ENCODINGS[format.lower()])


@router.post("/pages")
def image_pages(file: UploadFile = File(...)) -> dict:
    """A TIFF's pages (1.53.4): so every page can be opened, not only the first."""
    try:
        return {"pages": imaging.pages(file.file.read(), file.filename or "")}
    except imaging.DecodeError as exc:
        raise HTTPException(status_code=415, detail=str(exc)) from exc


@router.post("/drawing")
def drawing(file: UploadFile = File(...)) -> dict:
    """A .cdr or .cmx drawing's pages as SVG. 424 says the drawing reader is not installed."""
    try:
        return _drawing.read_bytes(file.file, file.filename or "")
    except _drawing.DrawingError as exc:
        raise HTTPException(status_code=exc.status, detail=str(exc)) from None


@router.post("/drawing/install")
def drawing_install() -> dict:
    """Downloads the drawing reader named in app/data/vectorimport.json into the data folder, checked against its record."""
    try:
        _drawing.install()
    except _drawing.DrawingError as exc:
        raise HTTPException(status_code=exc.status, detail=str(exc)) from None
    return {"installed": True}


@router.post("/decode-deep")
def decode_deep(file: UploadFile = File(...), page: int = Form(0)) -> Response:
    """A picture's pixels at their own depth (1.53.6, the parity plan's H1): RGBA, 16 bits a channel, little-endian,
    with X-Depth saying whether the file held 16 bits or 8 (widened). OpenCV reads 16-bit PNG and TIFF, which Pillow
    narrows to 8."""
    import cv2
    import numpy as np
    from app.services import contained
    raw = file.file.read()
    if dpx.is_dpx(raw):
        try:
            px, info = dpx.read(raw)
        except dpx.DpxError as exc:
            raise HTTPException(status_code=415, detail=str(exc)) from exc
        return Response(np.ascontiguousarray(px).astype("<u2").tobytes(), media_type="application/octet-stream",
                        headers={"X-Width": str(info["width"]), "X-Height": str(info["height"]), "X-Depth": "16", "X-Transfer": info["transfer"], "X-Bits": str(info["bits"])})
    if cin.is_cineon(raw):
        try:
            px, info = cin.read(raw)
        except cin.CinError as exc:
            raise HTTPException(status_code=415, detail=str(exc)) from exc
        return Response(np.ascontiguousarray(px).astype("<u2").tobytes(), media_type="application/octet-stream",
                        headers={"X-Width": str(info["width"]), "X-Height": str(info["height"]), "X-Depth": "16"})
    if pnm.is_pfm(raw):
        try:
            px = pnm.read_pfm(raw)
        except pnm.PnmError as exc:
            raise HTTPException(status_code=415, detail=str(exc)) from exc
        return Response(px.astype("<f4").tobytes(), media_type="application/octet-stream",
                        headers={"X-Width": str(px.shape[1]), "X-Height": str(px.shape[0]), "X-Depth": "32"})
    if pnm.is_pnm(raw):
        try:
            px, bits = pnm.read(raw)
        except pnm.PnmError as exc:
            raise HTTPException(status_code=415, detail=str(exc)) from exc
        return Response(np.ascontiguousarray(px.astype("<u2") * (257 if bits == 8 else 1)).tobytes(), media_type="application/octet-stream",
                        headers={"X-Width": str(px.shape[1]), "X-Height": str(px.shape[0]), "X-Depth": str(bits)})
    if fits.is_fits(raw):
        try:
            px, bits = fits.read(raw)
        except fits.FitsError as exc:
            raise HTTPException(status_code=415, detail=str(exc)) from exc
        return Response(np.ascontiguousarray(px).astype("<f4" if bits == 32 else "<u2").tobytes(), media_type="application/octet-stream",
                        headers={"X-Width": str(px.shape[1]), "X-Height": str(px.shape[0]), "X-Depth": str(bits)})
    if Path(file.filename or "").suffix.lower() in imaging.HEIF_SUFFIXES:
        if not imaging.HEIF:
            raise HTTPException(status_code=415, detail=imaging.HEIF_NO_DECODER)
        ran = contained.heif_deep(raw, page)
        if ran is None:
            raise HTTPException(status_code=415, detail="The HEIF file could not be read: its decoder stopped or took too long, so formvis left it.")
        status, deep = ran
        if status != "ok":
            raise HTTPException(status_code=413 if "limit" in str(deep) else 415, detail=str(deep))
        if deep is None:
            raise HTTPException(status_code=415, detail=imaging.HEIF_EIGHT_BIT)
        px = deep[0]
        if px.shape[1] > 30000 or px.shape[0] > 30000 or px.shape[0] * px.shape[1] > config.MAX_PIXELS:
            raise HTTPException(status_code=413, detail="The picture is larger than formvis edits in one piece.")
        return Response(px.astype("<u2").tobytes(), media_type="application/octet-stream",
                        headers={"X-Width": str(px.shape[1]), "X-Height": str(px.shape[0]), "X-Depth": "16", "X-Bits": str(deep[1])})
    if raw[:4] in (b"II*\x00", b"MM\x00*", b"II+\x00", b"MM\x00+"):
        try:
            from PIL import Image
            with Image.open(io.BytesIO(raw)) as probe:
                separated = probe.mode in ("CMYK", "LAB")
        except Exception:
            separated = False
        if separated:
            raise HTTPException(status_code=415, detail="A CMYK or Lab TIFF opens through its own colour path, not as RGB at its depth.")
    img = contained.decode_exr(raw) if contained.is_exr(raw) else cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_UNCHANGED)
    if img is None:
        raise HTTPException(status_code=415, detail="The picture could not be read at its depth." if not contained.is_exr(raw) else "The OpenEXR file could not be read; a malformed file is refused outside the engine.")
    if img.dtype in (np.float32, np.float64):   # 32 bits (1.53.9): Radiance HDR, OpenEXR and float TIFF, linear light
        img = img.astype(np.float32)
        if img.ndim == 2:
            img = np.stack([img, img, img], axis=2)
        img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB) if img.shape[2] == 3 else cv2.cvtColor(img, cv2.COLOR_BGRA2RGBA)
        if img.shape[2] == 3:
            img = np.dstack([img, np.ones(img.shape[:2], np.float32)])
        h, w = img.shape[:2]
        if w > 30000 or h > 30000 or w * h > config.MAX_PIXELS:
            raise HTTPException(status_code=413, detail="The picture is larger than formvis edits in one piece.")
        return Response(np.ascontiguousarray(img).astype("<f4").tobytes(), media_type="application/octet-stream", headers={"X-Width": str(w), "X-Height": str(h), "X-Depth": "32"})
    depth = 16 if img.dtype == np.uint16 else 8
    img = img.astype(np.uint16) * (257 if depth == 8 else 1)
    if img.ndim == 2:
        img = np.stack([img, img, img], axis=2)
    if img.shape[2] == 3:
        img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB); img = np.dstack([img, np.full(img.shape[:2], 65535, np.uint16)])
    else:
        img = cv2.cvtColor(img, cv2.COLOR_BGRA2RGBA)
    h, w = img.shape[:2]
    if w > 30000 or h > 30000 or w * h > config.MAX_PIXELS:
        raise HTTPException(status_code=413, detail="The picture is larger than formvis edits in one piece.")
    return Response(np.ascontiguousarray(img).astype("<u2").tobytes(), media_type="application/octet-stream", headers={"X-Width": str(w), "X-Height": str(h), "X-Depth": str(depth)})


@router.post("/exr-parts")
def exr_parts(file: UploadFile = File(...)) -> Response:
    """The parts of a multi-part OpenEXR (DEV_PLAN 36.15), each as RGBA float32 in linear light. The body is a 4-byte
    little-endian length, that many bytes of JSON ({count, width, height, parts: [{name, width, height, x, y}]}, x and
    y the part's data window offset on the canvas), then every part's pixels in order. A file of one part, or one the
    child cannot read as parts, has the JSON alone with count 1 and the caller opens it as before."""
    from app.services import contained
    raw = file.file.read()
    res = contained.decode_exr_parts(raw) if contained.is_exr(raw) else None
    if not res or res.get("count", 1) < 2:
        head = json.dumps({"count": 1}).encode()
        return Response(len(head).to_bytes(4, "little") + head, media_type="application/octet-stream")
    if res["width"] > 30000 or res["height"] > 30000 or res["width"] * res["height"] > config.MAX_PIXELS:
        raise HTTPException(status_code=413, detail="The picture is larger than formvis edits in one piece.")
    head = json.dumps({"count": res["count"], "width": res["width"], "height": res["height"], "parts": res["parts"]}).encode()
    body = b"".join(np.ascontiguousarray(px).astype("<f4").tobytes() for px in res["pixels"])
    return Response(len(head).to_bytes(4, "little") + head + body, media_type="application/octet-stream")


@router.post("/decode-split")
def decode_split(file: UploadFile = File(...)) -> Response:
    """A Targa with an alpha channel as an opaque RGB PNG, colours under zero alpha kept, and the alpha as a grey PNG.
    The body is a 4-byte little-endian length, that many bytes of JSON ({hasAlpha, width, height, rgb, alpha}, the two
    PNG lengths), then the two PNGs. A Targa whose alpha is all opaque gives the JSON alone with hasAlpha false."""
    from PIL import Image
    raw = file.file.read()
    if not tga.looks_like_tga(raw):
        raise HTTPException(status_code=415, detail="This is not a Targa file.")
    try:
        px = tga.read(raw)
    except tga.TgaError as exc:
        raise HTTPException(status_code=415, detail=str(exc)) from exc
    h, w = px.shape[:2]
    if not bool((px[..., 3] != 255).any()):
        head = json.dumps({"hasAlpha": False, "width": w, "height": h}).encode()
        return Response(len(head).to_bytes(4, "little") + head, media_type="application/octet-stream")
    rgb, alpha = io.BytesIO(), io.BytesIO()
    Image.fromarray(np.ascontiguousarray(px[..., :3]), "RGB").save(rgb, format="PNG", compress_level=1)
    Image.fromarray(np.ascontiguousarray(px[..., 3]), "L").save(alpha, format="PNG", compress_level=1)
    head = json.dumps({"hasAlpha": True, "width": w, "height": h, "rgb": rgb.tell(), "alpha": alpha.tell()}).encode()
    return Response(len(head).to_bytes(4, "little") + head + rgb.getvalue() + alpha.getvalue(), media_type="application/octet-stream")


@router.post("/exr-layout")
def exr_layout(file: UploadFile = File(...)) -> dict:
    """The channel groups of an OpenEXR for the Open EXR chooser: each part's groups (a part's own channels, or channels
    sharing a prefix such as diffuse.R) and the Cryptomatte sets with their object names."""
    from app.services import contained
    raw = file.file.read()
    if not contained.is_exr(raw):
        raise HTTPException(status_code=415, detail="This is not an OpenEXR file.")
    res = contained.inspect_exr(raw)
    if not res:
        raise HTTPException(status_code=415, detail="The OpenEXR file could not be read; a malformed file is refused outside the engine.")
    return res


@router.post("/exr-select")
def exr_select(file: UploadFile = File(...), picks: str = Form(...)) -> Response:
    """The groups `picks` names ([{part, key}] or [{crypto, object}], from /exr-layout) as RGBA float32, in the body
    format of /exr-parts."""
    from app.services import contained
    try:
        chosen = json.loads(picks)
        if not isinstance(chosen, list) or not chosen or not all(isinstance(x, dict) for x in chosen):
            raise ValueError
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="Picks must be a JSON list of groups from the layout.") from exc
    raw = file.file.read()
    res = contained.inspect_exr(raw, chosen) if contained.is_exr(raw) else None
    if not res or not res.get("count"):
        raise HTTPException(status_code=415, detail="None of the chosen groups could be read from the OpenEXR file.")
    if res["width"] > 30000 or res["height"] > 30000 or res["width"] * res["height"] > config.MAX_PIXELS:
        raise HTTPException(status_code=413, detail="The picture is larger than formvis edits in one piece.")
    head = json.dumps({"count": res["count"], "width": res["width"], "height": res["height"], "parts": res["parts"]}).encode()
    body = b"".join(np.ascontiguousarray(px).astype("<f4").tobytes() for px in res["pixels"])
    return Response(len(head).to_bytes(4, "little") + head + body, media_type="application/octet-stream")


@router.post("/encode-deep")
def encode_deep(file: UploadFile = File(...), width: int = Form(...), height: int = Form(...), format: str = Form("png"), icc: UploadFile | None = File(default=None), icc_name: str = Form(""), options: str = Form("")) -> Response:
    """A 16-bit PNG or TIFF from RGBA, 16 bits a channel, little-endian (1.53.6, H1). `icc`, when sent, is embedded in
    the 16-bit PNG (iCCP) and TIFF (tag 34675), the profile the pixels are in. `options` for EXR: compression (none, rle,
    zips, zip, piz, pxr24, b44, b44a, dwaa, dwab), half (16-bit float) and channels (rgba, rgb, ya, y)."""
    import cv2
    import numpy as np
    try:
        opts = json.loads(options) if options else {}
        if not isinstance(opts, dict):
            raise ValueError
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="The format options must be a JSON object.") from exc
    if format not in ("png", "tiff", "hdr", "exr", "tiff32", "pfm"):
        raise HTTPException(status_code=422, detail="Deep export is 16-bit PNG or TIFF, or 32-bit Radiance HDR, OpenEXR, PFM or TIFF.")
    raw = file.file.read()
    wide = format in ("hdr", "exr", "tiff32", "pfm")   # 32 bits (1.53.9): float, linear light
    if width <= 0 or height <= 0 or len(raw) != width * height * (16 if wide else 8):
        raise HTTPException(status_code=422, detail="The pixels do not match the size given.")
    img = np.frombuffer(raw, "<f4" if wide else "<u2").reshape(height, width, 4)
    if format == "pfm":   # colour PFM: three little-endian floats a pixel, rows bottom to top, no alpha
        return Response(f"PF\n{width} {height}\n-1.0\n".encode("ascii") + np.ascontiguousarray(img[::-1, :, :3]).astype("<f4").tobytes(), media_type="image/x-portable-floatmap")
    if format == "hdr":   # Radiance holds no alpha
        ok, out = cv2.imencode(".hdr", cv2.cvtColor(np.ascontiguousarray(img[..., :3]), cv2.COLOR_RGB2BGR))
    elif format == "exr":
        from app.services import contained
        if str(opts.get("compression", "zip")).lower() not in contained.EXR_COMPRESSIONS or str(opts.get("channels", "rgba")).lower() not in ("rgba", "rgb", "ya", "y"):
            raise HTTPException(status_code=422, detail="Unknown OpenEXR compression or channel set.")
        keep = {k: opts[k] for k in ("compression", "half", "channels") if k in opts}
        if str(keep.get("compression", "zip")).lower() == "zip" and not keep.get("half") and keep.get("channels", "rgba") == "rgba":
            keep = {}
        data = contained.encode_exr(cv2.cvtColor(np.ascontiguousarray(img), cv2.COLOR_RGBA2BGRA), keep)
        if data is None:
            raise HTTPException(status_code=500, detail="The OpenEXR file could not be written.")
        return Response(data, media_type="image/x-exr")
    else:
        ok, out = cv2.imencode({"png": ".png", "tiff": ".tif", "tiff32": ".tif"}[format], cv2.cvtColor(np.ascontiguousarray(img), cv2.COLOR_RGBA2BGRA))
    if not ok:
        raise HTTPException(status_code=500, detail="The 16-bit file could not be written.")
    data = out.tobytes()
    profile = icc.file.read() if icc else b""
    if len(profile) > 1_000_000:
        raise HTTPException(status_code=422, detail="The colour profile is too large.")
    if profile and format == "png":
        import struct
        import zlib
        label = icc_name.encode("latin-1", "ignore").replace(b"\x00", b"")[:79] or b"ICC profile"
        body = b"iCCP" + label + b"\x00\x00" + zlib.compress(profile)
        chunk = struct.pack(">I", len(body) - 4) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)
        data = data[:33] + chunk + data[33:]   # straight after IHDR, before any data
    elif profile and format == "tiff":
        import tifffile
        buf = io.BytesIO()
        tifffile.imwrite(buf, np.ascontiguousarray(img), photometric="rgb", extrasamples=["unassalpha"], compression="zlib", extratags=[(34675, "B", len(profile), profile, True)])
        data = buf.getvalue()
    return Response(data, media_type={"png": "image/png", "hdr": "image/vnd.radiance", "exr": "image/x-exr"}.get(format, "image/tiff"))


@router.post("/encode-dpx")
def encode_dpx(file: UploadFile = File(...), width: int = Form(...), height: int = Form(...), bits: int = Form(10), transfer: str = Form("log"), big_endian: bool = Form(True), name: str = Form("")) -> Response:
    """A DPX film scan (DEV_PLAN 28.2) from RGBA, 16 bits a channel, little-endian, sRGB encoded: 8, 10, 12 or 16 bits,
    the transfer (linear, density or log) written into the header and applied to the data."""
    raw = file.file.read()
    if width <= 0 or height <= 0 or len(raw) != width * height * 8:
        raise HTTPException(status_code=422, detail="The pixels do not match the size given.")
    try:
        data = dpx.write(np.frombuffer(raw, "<u2").reshape(height, width, 4), bits, transfer, big_endian, name)
    except dpx.DpxError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return Response(data, media_type="image/x-dpx")


@router.post("/encode-pnm")
def encode_pnm(file: UploadFile = File(...), width: int = Form(...), height: int = Form(...), kind: str = Form("ppm")) -> Response:
    """A Netpbm file from RGBA at 16 bits a channel, little-endian (a 16-bit document): P4, P5, P6 or P7 with a maxval of 65535."""
    raw = file.file.read()
    if width <= 0 or height <= 0 or len(raw) != width * height * 8:
        raise HTTPException(status_code=422, detail="The pixels do not match the size given.")
    try:
        data = pnm.write(np.frombuffer(raw, "<u2").reshape(height, width, 4).astype(np.uint16), kind)
    except pnm.PnmError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return Response(data, media_type="image/x-portable-anymap")


_PSD_BLENDS = {"normal": "NORMAL", "multiply": "MULTIPLY", "screen": "SCREEN", "overlay": "OVERLAY", "darken": "DARKEN", "lighten": "LIGHTEN",
               "color-dodge": "COLOR_DODGE", "color-burn": "COLOR_BURN", "hard-light": "HARD_LIGHT", "soft-light": "SOFT_LIGHT", "difference": "DIFFERENCE",
               "exclusion": "EXCLUSION", "hue": "HUE", "saturation": "SATURATION", "color": "COLOR", "luminosity": "LUMINOSITY", "linear-burn": "LINEAR_BURN",
               "linear-dodge": "LINEAR_DODGE", "vivid-light": "VIVID_LIGHT", "linear-light": "LINEAR_LIGHT", "pin-light": "PIN_LIGHT", "hard-mix": "HARD_MIX",
               "subtract": "SUBTRACT", "divide": "DIVIDE", "darker-color": "DARKER_COLOR", "lighter-color": "LIGHTER_COLOR", "dissolve": "DISSOLVE"}


def _pack(meta: dict, chunks: list[bytes]) -> bytes:
    head = json.dumps(meta).encode()
    return len(head).to_bytes(4, "little") + head + b"".join(chunks)


@router.post("/encode-tiff16")
def encode_tiff16(width: int = Form(...), height: int = Form(...), space: str = Form(...), file: list[UploadFile] = File(...)) -> Response:
    """16-bit CMYK and Lab TIFFs (1.57.8), which Pillow does not write, through tifffile (BSD-3-Clause, Christoph
    Gohlke): CMYK as separated inks with the document's profile embedded; Lab as CIELab with L* over 0 to 65535 and a*
    and b* as signed 16-bit values (a* times 256), as the TIFF specification has them. The window sends
    16-bit values: inks, or L and a and b in its own encoding (a and b at half for neutral). zlib-compressed."""
    import tifffile
    parts = {f.filename: f.file.read() for f in file}
    raw = parts.get("values.raw", b"")
    n = 4 if space == "cmyk" else 3
    if space not in ("cmyk", "lab") or width <= 0 or height <= 0 or width * height > config.MAX_PIXELS or len(raw) != width * height * n * 2:
        raise HTTPException(status_code=422, detail="The 16-bit values do not match the size given.")
    v = np.frombuffer(raw, "<u2").reshape(height, width, n)
    out = io.BytesIO()
    if space == "cmyk":
        icc = parts.get("profile.icc")
        tifffile.imwrite(out, v, photometric="separated", compression="zlib", extratags=[(34675, "B", len(icc), icc, True)] if icc else [])
    else:
        lab = v.astype(np.int32)
        ab = np.round((lab[..., 1:] / 65535.0 * 255.0 - 128.0) * 256.0).astype(np.int32)
        packed = np.empty((height, width, 3), np.uint16)
        packed[..., 0] = lab[..., 0].astype(np.uint16)
        packed[..., 1:] = (ab & 0xFFFF).astype(np.uint16)
        tifffile.imwrite(out, packed, photometric="cielab", compression="zlib")
    return Response(out.getvalue(), media_type="image/tiff")


@router.post("/encode-lab-tiff")
def encode_lab_tiff(width: int = Form(...), height: int = Form(...), file: UploadFile = File(...)) -> Response:
    """A Lab TIFF (1.56.6, DEV_PLAN 22.9): 8-bit CIELab (photometric 8) as the TIFF specification has it,
    L* as L * 255 / 100 and a* and b* as signed bytes. The window sends a and b offset by 128; they are turned signed
    here, since Pillow writes the bytes it is given (its own reading of such a file differs, which a spec reader's
    does not), and the file is LZW-compressed."""
    from PIL import Image
    raw = file.file.read()
    if width <= 0 or height <= 0 or width * height > config.MAX_PIXELS or len(raw) != width * height * 3:
        raise HTTPException(status_code=422, detail="The Lab pixels do not match the size given.")
    px = np.frombuffer(raw, np.uint8).reshape(height, width, 3).copy()
    px[..., 1:] = ((px[..., 1:].astype(np.int16) - 128) & 0xFF).astype(np.uint8)
    out = io.BytesIO()
    Image.frombytes("LAB", (width, height), px.tobytes()).save(out, "TIFF", compression="tiff_lzw")
    return Response(out.getvalue(), media_type="image/tiff")


@router.post("/decode-lab")
def decode_lab(file: UploadFile = File(...)) -> Response:
    """Lab TIFF and PSD opened as Lab (1.58.1, DEV_PLAN 22.11): a 4-byte length, a JSON header (width, height, bits,
    layers with name, left, top, width, height, opacity, visible), then each layer's L, a, b and alpha as 16-bit values
    in the window's encoding (L over 0 to 65535; a and b offset by 128 over 0 to 65535, half for neutral). An 8-bit
    CIELab TIFF is read by Pillow with a* and b* as signed bytes, as the TIFF specification has them; a 16-bit one by
    tifffile (a* and b* signed, a* times 256); a Lab PSD by psd-tools, each pixel layer through Pillow's LAB (a PSD
    keeps a and b offset by 128), or the flat image when it has no layers. 204 for a file that is not Lab."""
    from PIL import Image
    data = file.file.read()
    layers: list[dict] = []
    blobs: list[bytes] = []
    bits = 8

    def add(name: str, left: int, top: int, lab: np.ndarray, alpha: np.ndarray | None, opacity: int = 255, visible: bool = True) -> None:
        h, w = lab.shape[:2]
        a = np.full((h, w), 65535, np.uint16) if alpha is None else alpha.astype(np.uint16)
        blobs.append(np.dstack([lab.astype(np.uint16), a]).astype("<u2").tobytes())
        layers.append({"name": name, "left": int(left), "top": int(top), "width": int(w), "height": int(h), "opacity": int(opacity), "visible": bool(visible)})

    if data[:4] == b"8BPS":
        from psd_tools import PSDImage
        from psd_tools.constants import ColorMode
        try:
            psd = PSDImage.open(io.BytesIO(data))
        except Exception:
            return Response(status_code=204)
        if psd.color_mode != ColorMode.LAB:
            return Response(status_code=204)
        W, H = psd.width, psd.height
        pixel = [l for l in psd.descendants() if l.kind == "pixel" and l.width > 0 and l.height > 0]
        def from_numpy(v: np.ndarray) -> np.ndarray:
            # The PSD layout stores a Lab PSD's L, a and b each over 0 to 255, a and b offset by 128; psd-tools'
            # numpy gives them over 0 to 1, which is formvis's own encoding. (psd-tools' own Lab writer puts a* and b*
            # signed on disk instead, which is not the PSD layout; such files read wrongly here.)
            return np.clip(np.asarray(v, np.float64)[..., :3], 0, 1) * 65535.0

        for layer in pixel:
            col = layer.numpy("color")
            if col is None:
                continue
            lab = from_numpy(col)
            # Transparency from psd-tools' shape channel: Pillow's LAB bands are L, A and B, and its A is a*, not alpha.
            try:
                shape = layer.numpy("shape")
                alpha = None if shape is None else np.clip(np.asarray(shape, np.float64).reshape(lab.shape[:2]), 0, 1) * 65535.0
            except Exception:
                alpha = None
            add(layer.name, layer.left, layer.top, lab, alpha, layer.opacity, layer.visible)
        if not layers:
            flat = psd.numpy("color")
            if flat is None:
                return Response(status_code=204)
            add("Background", 0, 0, from_numpy(flat), None)
    elif data[:4] in (b"II*\x00", b"MM\x00*"):
        try:
            im = Image.open(io.BytesIO(data))
            im.load()
        except Exception:
            im = None
        W = H = 0
        if im is not None and im.mode == "LAB":
            # The TIFF specification's CIELab has a* and b* signed, as formvis (1.56.6) writes them; Pillow
            # hands the file's bytes over as they are (and writes its own files with them offset, which this reads as
            # the specification says).
            W, H = im.size
            v = np.asarray(im, np.uint8)[..., :3].astype(np.int16)
            ab = np.where(v[..., 1:] > 127, v[..., 1:] - 256, v[..., 1:]).astype(np.float64)
            add("Background", 0, 0, np.dstack([v[..., 0] * 257.0, (ab + 128.0) * 257.0]), None)
        else:
            import tifffile
            try:
                page = tifffile.TiffFile(io.BytesIO(data)).pages[0]
            except Exception:
                return Response(status_code=204)
            if int(page.photometric) != 8 or page.bitspersample != 16:
                return Response(status_code=204)
            v = page.asarray().astype(np.int32)
            ab = np.where(v[..., 1:] > 32767, v[..., 1:] - 65536, v[..., 1:]) / 256.0
            lab = np.dstack([v[..., 0], np.clip((ab + 128.0) / 255.0, 0, 1) * 65535.0])
            H, W = lab.shape[:2]
            bits = 16
            add("Background", 0, 0, lab, None)
    else:
        return Response(status_code=204)
    head = json.dumps({"width": int(W), "height": int(H), "bits": bits, "layers": layers}).encode()
    return Response(len(head).to_bytes(4, "little") + head + b"".join(blobs), media_type="application/octet-stream")


@router.post("/decode-cmyk-psd")
def decode_cmyk_psd(file: UploadFile = File(...)) -> Response:
    """A CMYK PSD's layers as ink (1.56.1, DEV_PLAN 22.8), read by psd-tools (MIT): a 4-byte length, a JSON header
    (the document's size and each pixel layer's name, place, size, opacity, visibility and blend mode), then each
    layer's C, M, Y, K and alpha bytes in turn (a layer mask folded into the alpha), then the embedded profile. 204
    when the file is not a CMYK PSD, so the usual reader goes on."""
    from PIL import Image
    from psd_tools import PSDImage
    from psd_tools.constants import ColorMode, Resource
    data = file.file.read()
    try:
        psd = PSDImage.open(io.BytesIO(data))
    except Exception:
        return Response(status_code=204)
    if psd.color_mode != ColorMode.CMYK or psd.depth != 8:
        return Response(status_code=204)
    if psd.width * psd.height > config.MAX_PIXELS:
        raise HTTPException(status_code=413, detail="The picture is larger than formvis edits in one piece.")
    layers, chunks = [], []
    for layer in psd.descendants():
        if layer.is_group() or not layer.has_pixels() or layer.width <= 0 or layer.height <= 0:
            continue
        ink = layer.topil(apply_icc=False)
        if ink is None or ink.mode != "CMYK":
            continue
        arr = layer.numpy()
        alpha = np.clip(arr[..., 4] * 255 + 0.5, 0, 255).astype(np.uint8) if arr is not None and arr.shape[-1] >= 5 else np.full((layer.height, layer.width), 255, np.uint8)
        m = layer.mask
        if m is not None and not m.disabled and m.width > 0 and m.height > 0:
            mi = np.asarray(m.topil().convert("L"), np.float32) / 255.0
            full = np.full((layer.height, layer.width), m.background_color / 255.0, np.float32)
            x0, y0 = m.left - layer.left, m.top - layer.top
            sx0, sy0, sx1, sy1 = max(0, -x0), max(0, -y0), min(m.width, layer.width - x0), min(m.height, layer.height - y0)
            if sx1 > sx0 and sy1 > sy0:
                full[y0 + sy0:y0 + sy1, x0 + sx0:x0 + sx1] = mi[sy0:sy1, sx0:sx1]
            alpha = np.clip(alpha.astype(np.float32) * full + 0.5, 0, 255).astype(np.uint8)
        px = np.concatenate([np.asarray(ink, np.uint8).reshape(layer.height, layer.width, 4), alpha[..., None]], axis=-1)
        chunks.append(px.tobytes())
        layers.append({"name": layer.name, "left": layer.left, "top": layer.top, "width": layer.width, "height": layer.height,
                       "opacity": layer.opacity, "visible": layer.is_visible(),
                       "blend": next((k for k, v in _PSD_BLENDS.items() if v == getattr(layer.blend_mode, "name", "NORMAL")), "normal")})
    if not layers:
        flat = psd.topil(apply_icc=False)
        if flat is not None and flat.mode == "CMYK":
            chunks.append(np.concatenate([np.asarray(flat, np.uint8).reshape(psd.height, psd.width, 4), np.full((psd.height, psd.width, 1), 255, np.uint8)], axis=-1).tobytes())
            layers.append({"name": "Background", "left": 0, "top": 0, "width": psd.width, "height": psd.height, "opacity": 255, "visible": True, "blend": "normal"})
    icc = psd.image_resources.get_data(Resource.ICC_PROFILE) or b""
    return Response(_pack({"width": psd.width, "height": psd.height, "layers": layers, "icc": len(icc)}, chunks + [icc]), media_type="application/octet-stream")


@router.post("/encode-cmyk-psd")
def encode_cmyk_psd(meta: str = Form(...), file: UploadFile = File(...)) -> Response:
    """A layered CMYK PSD (1.56.1), written by psd-tools: the request's `meta` names the document's size and each
    layer's name, place, size, opacity, visibility and blend mode; `file` holds the composite's C, M, Y, K and alpha
    bytes, then each layer's, then the profile. A layer's transparency is stored as a layer mask, as CMYK
    documents hold no transparency band."""
    from PIL import Image
    from psd_tools import PSDImage
    from psd_tools.api.layers import PixelLayer
    from psd_tools.constants import BlendMode, Resource
    from psd_tools.psd.image_resources import ImageResource
    try:
        m = json.loads(meta)
        W, H, raw = int(m["width"]), int(m["height"]), file.file.read()
    except (ValueError, KeyError, TypeError) as exc:
        raise HTTPException(status_code=422, detail="The document's description could not be read.") from exc
    if W <= 0 or H <= 0 or W * H > config.MAX_PIXELS:
        raise HTTPException(status_code=422, detail="The document's size is out of range.")
    at = W * H * 5
    if len(raw) < at:
        raise HTTPException(status_code=422, detail="The composite does not match the size given.")

    def paper(px: np.ndarray) -> Image.Image:
        a = px[..., 4:5].astype(np.float32) / 255.0
        return Image.fromarray(np.clip(px[..., :4].astype(np.float32) * a + 0.5, 0, 255).astype(np.uint8), "CMYK")

    psd = PSDImage.frompil(paper(np.frombuffer(raw[:at], np.uint8).reshape(H, W, 5)))
    for lm in m.get("layers", []):
        w, h = int(lm["width"]), int(lm["height"])
        n = w * h * 5
        if w <= 0 or h <= 0 or at + n > len(raw):
            raise HTTPException(status_code=422, detail=f"Layer \"{lm.get('name', '')}\" does not match its size.")
        px = np.frombuffer(raw[at:at + n], np.uint8).reshape(h, w, 5)
        at += n
        layer = PixelLayer.frompil(Image.fromarray(np.ascontiguousarray(px[..., :4]), "CMYK"), psd, str(lm.get("name", "Layer")), top=int(lm["top"]), left=int(lm["left"]))
        if (px[..., 4] < 255).any():
            layer.create_mask(Image.fromarray(np.ascontiguousarray(px[..., 4]), "L"), top=int(lm["top"]), left=int(lm["left"]))
        layer.opacity = max(0, min(255, int(lm.get("opacity", 255))))
        layer.visible = bool(lm.get("visible", True))
        layer.blend_mode = BlendMode[_PSD_BLENDS.get(str(lm.get("blend", "normal")), "NORMAL")]
    icc = raw[at:]
    if icc:
        psd._record.image_resources[Resource.ICC_PROFILE] = ImageResource(key=Resource.ICC_PROFILE, data=icc)
    out = io.BytesIO()
    psd.save(out)
    return Response(out.getvalue(), media_type="image/vnd.adobe.photoshop")


@router.post("/encode-lab-psd")
def encode_lab_psd(meta: str = Form(...), file: UploadFile = File(...)) -> Response:
    """A layered Lab PSD (DEV_PLAN 36.11, colour mode 9), written by psd-tools in the PSD layout: L over 0 to 255
    for 0 to 100, a and b over 0 to 255 with 128 for zero. `meta` names the document's size and each layer's name,
    place, size, opacity, visibility and blend mode; `file` holds the composite's L, a and b bytes (laid on white
    already), then each layer's L, a, b and alpha bytes. A layer's transparency is its transparency channel, which
    the Lab reader (decode-lab) takes back. psd-tools' own Lab writer converts from RGB and would change the values,
    so the document is built as RGBA, which keeps the transparency band, and turned to Lab at the end with the
    bytes untouched."""
    from PIL import Image
    from psd_tools import PSDImage
    from psd_tools.api.layers import PixelLayer
    from psd_tools.constants import BlendMode, ColorMode
    try:
        m = json.loads(meta)
        W, H, raw = int(m["width"]), int(m["height"]), file.file.read()
    except (ValueError, KeyError, TypeError) as exc:
        raise HTTPException(status_code=422, detail="The document's description could not be read.") from exc
    if W <= 0 or H <= 0 or W * H > config.MAX_PIXELS:
        raise HTTPException(status_code=422, detail="The document's size is out of range.")
    at = W * H * 3
    if len(raw) < at:
        raise HTTPException(status_code=422, detail="The composite does not match the size given.")
    comp = np.frombuffer(raw[:at], np.uint8).reshape(H, W, 3)
    psd = PSDImage.frompil(Image.fromarray(np.dstack([comp, np.full((H, W), 255, np.uint8)]), "RGBA"))
    for lm in m.get("layers", []):
        w, h = int(lm["width"]), int(lm["height"])
        n = w * h * 4
        if w <= 0 or h <= 0 or at + n > len(raw):
            raise HTTPException(status_code=422, detail=f"Layer \"{lm.get('name', '')}\" does not match its size.")
        px = np.frombuffer(raw[at:at + n], np.uint8).reshape(h, w, 4)
        at += n
        layer = PixelLayer.frompil(Image.fromarray(np.ascontiguousarray(px), "RGBA"), psd, str(lm.get("name", "Layer")), top=int(lm["top"]), left=int(lm["left"]))
        layer.opacity = max(0, min(255, int(lm.get("opacity", 255))))
        layer.visible = bool(lm.get("visible", True))
        layer.blend_mode = BlendMode[_PSD_BLENDS.get(str(lm.get("blend", "normal")), "NORMAL")]
    header = psd._record.header
    header.color_mode = ColorMode.LAB
    header.channels = 3
    psd._record.image_data.set_data([np.ascontiguousarray(comp[..., i]).tobytes() for i in range(3)], header)
    out = io.BytesIO()
    psd._record.write(out)   # not psd.save, which would redraw the composite as RGB
    return Response(out.getvalue(), media_type="image/vnd.adobe.photoshop")


@router.post("/decode-cmyk")
def decode_cmyk(file: UploadFile = File(...)) -> Response:
    """A CMYK picture's ink (1.54.0, the parity plan's H1): C, M, Y, K and alpha, a byte each, then the embedded
    profile's bytes (X-Profile-Bytes long, 0 when none). 204 when the file is not CMYK, so the usual decode goes on."""
    from PIL import Image, UnidentifiedImageError
    data = file.file.read()
    try:
        with Image.open(io.BytesIO(data)) as img:
            if img.mode != "CMYK":
                return Response(status_code=204)
            w, h = img.size
            if w > 30000 or h > 30000 or w * h > config.MAX_PIXELS:
                raise HTTPException(status_code=413, detail="The picture is larger than formvis edits in one piece.")
            icc = img.info.get("icc_profile") or b""
            ink = np.asarray(img).reshape(h * w, 4)
    except (UnidentifiedImageError, OSError, ValueError):
        return Response(status_code=204)
    px = np.concatenate([ink, np.full((h * w, 1), 255, np.uint8)], axis=1).astype(np.uint8).tobytes()
    return Response(px + icc, media_type="application/octet-stream", headers={"X-Width": str(w), "X-Height": str(h), "X-Profile-Bytes": str(len(icc))})


@router.post("/decode-gray")
def decode_gray(file: UploadFile = File(...)) -> Response:
    """An 8-bit grayscale picture as it is stored: the gray byte and alpha byte of every pixel, then the embedded profile
    when it is a gray one (X-Profile-Bytes long, 0 when none). 204 when the file is not 8-bit gray, so the usual decode
    goes on."""
    from PIL import Image, ImageOps, UnidentifiedImageError
    from app.services import colour
    data = file.file.read()
    try:
        with Image.open(io.BytesIO(data)) as img:
            if img.mode not in ("L", "LA") or getattr(img, "n_frames", 1) > 1:
                return Response(status_code=204)
            w, h = img.size
            if w > 30000 or h > 30000 or w * h > config.MAX_PIXELS:
                raise HTTPException(status_code=413, detail="The picture is larger than formvis edits in one piece.")
            icc = img.info.get("icc_profile") or b""
            la = ImageOps.exif_transpose(img).convert("LA")
            w, h = la.size
            px = np.asarray(la, np.uint8).reshape(h * w, 2)
    except (UnidentifiedImageError, OSError, ValueError):
        return Response(status_code=204)
    try:
        if icc and colour.describe(icc)["space"] != "GRAY":
            icc = b""
    except colour.ColourError:
        icc = b""
    return Response(px.tobytes() + icc, media_type="application/octet-stream", headers={"X-Width": str(w), "X-Height": str(h), "X-Profile-Bytes": str(len(icc))})


@router.post("/encode-cmyk")
def encode_cmyk(file: UploadFile = File(...), width: int = Form(...), height: int = Form(...), format: str = Form("tiff"), quality: int = Form(90), dpi: int = Form(72), icc: UploadFile | None = File(default=None)) -> Response:
    """A CMYK TIFF or JPEG from C, M, Y, K and alpha bytes (1.54.0): alpha lays the ink over paper, the profile embedded."""
    from PIL import Image
    if format not in ("tiff", "jpg"):
        raise HTTPException(status_code=422, detail="CMYK export is TIFF or JPEG.")
    raw = file.file.read()
    if width <= 0 or height <= 0 or len(raw) != width * height * 5:
        raise HTTPException(status_code=422, detail="The pixels do not match the size given.")
    px = np.frombuffer(raw, np.uint8).reshape(height, width, 5).astype(np.float32)
    ink = np.clip(px[..., :4] * (px[..., 4:5] / 255.0) + 0.5, 0, 255).astype(np.uint8)
    img = Image.fromarray(ink, "CMYK")
    out = io.BytesIO()
    extra = {"icc_profile": icc.file.read()} if icc else {}
    if format == "jpg":
        img.save(out, "JPEG", quality=max(1, min(100, quality)), dpi=(dpi, dpi), **extra)
    else:
        img.save(out, "TIFF", compression="tiff_deflate", dpi=(dpi, dpi), **extra)
    return Response(out.getvalue(), media_type="image/jpeg" if format == "jpg" else "image/tiff")


@router.post("/decode")
def decode(file: UploadFile = File(...), page: int = Form(0), camera_profile: str = Form("auto"), wb: str = Form("as_shot"), temperature: float = Form(0.0), tint: float = Form(0.0), bits: int = Form(8), half: bool = Form(False), develop: str = Form(""), space: str = Form("srgb")) -> Response:
    """Any picture to a PNG. For a camera RAW (DEV_PLAN 36.21): `wb` (as_shot, auto or daylight), `temperature` and `tint`
    (-100 to 100) set the white balance at the RAW stage; `half` decodes at half size for Camera Raw's preview; `bits=16`
    returns RGBA 16-bit little-endian samples instead of a PNG (X-Depth: 16), in ProPhoto RGB when `space` is prophoto
    (X-Profile: prophoto; the 16-bit route only). `develop` is a JSON object of RAW-stage
    controls (raw_develop.options: exposure, recovery, noise, blackPoint, shadows, highlights, clarity, texture, dehaze).
    A RAW is known by its bytes as well as its suffix. The defaults are the plain as-shot decode."""
    data = file.file.read()
    try:
        opts = raw_develop.options(develop)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    if bits == 16 and imaging.is_raw(data, file.filename or ""):
        try:
            px, width, height = imaging.raw_deep(data, file.filename or "", wb, temperature, tint, half, opts, space)
        except imaging.DecodeError as exc:
            raise HTTPException(status_code=415, detail=str(exc)) from exc
        return Response(px, media_type="application/octet-stream", headers={"X-Width": str(width), "X-Height": str(height), "X-Depth": "16", "X-Profile": space})
    if fits.is_fits(data):   # DEV_PLAN 34.7: the stretched reading, scaled to 8 bits
        import cv2
        try:
            px, bits = fits.read(data)
        except fits.FitsError as exc:
            raise HTTPException(status_code=415, detail=str(exc)) from exc
        px8 = (px >> 8).astype(np.uint8) if bits == 16 else np.rint(np.clip(px, 0.0, 1.0) * 255.0).astype(np.uint8)
        ok, enc = cv2.imencode(".png", cv2.cvtColor(np.ascontiguousarray(px8), cv2.COLOR_RGBA2BGRA))
        if not ok:
            raise HTTPException(status_code=415, detail="The FITS picture could not be converted.")
        return Response(content=enc.tobytes(), media_type="image/png", headers={"X-Width": str(px.shape[1]), "X-Height": str(px.shape[0])})
    try:
        png, width, height = imaging.decode_to_png(data, file.filename or "", page, camera_profile, wb, temperature, tint, half, opts)
    except imaging.DecodeError as exc:
        raise HTTPException(status_code=415, detail=str(exc)) from exc
    return Response(content=png, media_type="image/png", headers={"X-Width": str(width), "X-Height": str(height)})


@router.post("/raw-info")
def raw_info(file: UploadFile = File(...)) -> dict:
    """The open summary of a camera RAW: make and model, raw and visible sensor sizes, CFA pattern, white balance
    multipliers, orientation (EXIF value), baseline exposure, black and white levels. 415 for anything LibRaw cannot read."""
    data = file.file.read()
    if not imaging.is_raw(data, file.filename or ""):
        raise HTTPException(status_code=415, detail=f"{file.filename or 'The file'} is not a camera RAW file.")
    try:
        return imaging.raw_info(data, file.filename or "")
    except imaging.DecodeError as exc:
        raise HTTPException(status_code=415, detail=str(exc)) from exc


@router.post("/frames")
def animation_frames(file: UploadFile = File(...)) -> Response:
    """The frames of an animated GIF or WebP. The body is a 4-byte little-endian length, that many bytes of JSON
    ({count, width, height, plays, frames: [{delay, length}]}, delay in milliseconds, plays 0 for forever), then every
    frame's PNG in order. A file of one frame, or any other format, has the JSON {count: 1} alone."""
    try:
        res = imaging.frames(file.file.read(), file.filename or "")
    except imaging.DecodeError as exc:
        raise HTTPException(status_code=415, detail=str(exc)) from exc
    if res is None:
        head = json.dumps({"count": 1}).encode()
        return Response(len(head).to_bytes(4, "little") + head, media_type="application/octet-stream")
    head = json.dumps({"count": len(res["frames"]), "width": res["width"], "height": res["height"], "plays": res["plays"], "frames": [{"delay": f["delay"], "length": len(f["png"])} for f in res["frames"]]}).encode()
    return Response(len(head).to_bytes(4, "little") + head + b"".join(f["png"] for f in res["frames"]), media_type="application/octet-stream")


@router.post("/camera-profiles")
def camera_profile_list(file: UploadFile = File(...)) -> dict:
    """The camera a RAW file came from and the DNG camera profiles in the profile folders that are made for it (Develop's
    Profile list), with the one the file opens with when none is chosen."""
    camera = camera_profiles.camera_of(file.file.read(8 * 1024 * 1024))
    found = camera_profiles.for_camera(camera)
    auto = camera_profiles.automatic(camera)
    return {"camera": camera, "profiles": [{"id": e["id"], "name": e["name"], "camera": e["camera"], "file": e["file"]} for e in found], "auto": auto["id"] if auto else None,
            "folders": [str(d) for d in camera_profiles.folders()]}


@router.post("/pdf-pages")
def pdf_pages(file: list[UploadFile] = File(...), dpi: int = Form(72), jpeg: bool = Form(False), quality: int = Form(90), icc: UploadFile | None = File(default=None)) -> Response:
    """One multipage PDF (DEV_PLAN 29.4, Artboards to PDF): a page per PNG, in the order sent, each at its own size in
    points from `dpi`. Flattened on white. Encoding: JPEG at `quality`, or lossless (JPEG 2000 reversible, falling back
    to JPEG at 100 when the engine's Pillow has no JPEG 2000). `icc`, an RGB profile, becomes the ICCBased colour space
    of every page image (header X-ICC: embedded); another kind of profile is not carried (X-ICC: skipped)."""
    from PIL import Image, ImageCms
    if not file or len(file) > 200:
        raise HTTPException(status_code=422, detail="Send between 1 and 200 pages.")
    profile_bytes = b""
    if icc is not None:
        profile_bytes = icc.file.read()
        try:
            rgb_profile = ImageCms.ImageCmsProfile(io.BytesIO(profile_bytes)).profile.xcolor_space.strip() == "RGB"
        except Exception as exc:
            raise HTTPException(status_code=422, detail="The colour profile could not be read.") from exc
        if not rgb_profile:
            profile_bytes = b""
    pages = []
    for part in file:
        try:
            with Image.open(io.BytesIO(part.file.read())) as src:
                src.load()
                if src.width * src.height > config.MAX_PIXELS:
                    raise HTTPException(status_code=413, detail="A page is larger than formvis edits in one piece.")
                rgba = src.convert("RGBA")
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(status_code=415, detail=f"A page could not be read: {exc}") from exc
        flat = Image.new("RGBA" if not jpeg else "RGB", rgba.size, (255, 255, 255, 255) if not jpeg else (255, 255, 255))
        flat.paste(rgba, mask=rgba.getchannel("A"))
        if not jpeg:
            flat.putalpha(255)   # RGBA is written as JPEG 2000 (reversible), so no pixel is changed
        pages.append(flat)
    res = float(max(1, dpi))
    out = io.BytesIO()
    try:
        pages[0].save(out, "PDF", save_all=True, append_images=pages[1:], resolution=res, quality=max(1, min(100, quality)))
    except Exception:
        if jpeg:
            raise
        out = io.BytesIO()
        rgb = [p.convert("RGB") for p in pages]
        rgb[0].save(out, "PDF", save_all=True, append_images=rgb[1:], resolution=res, quality=100)
    document, state = out.getvalue(), {"X-ICC": "skipped"} if icc is not None else {}
    if profile_bytes:
        from app.services import pdf_icc

        try:
            tagged, count = pdf_icc.embed_rgb_profile(document, profile_bytes)
        except ValueError:
            tagged, count = document, 0
        if count:
            document, state = tagged, {"X-ICC": "embedded"}
    return Response(document, media_type="application/pdf", headers=state)


@router.post("/export")
def export(file: UploadFile = File(...), name: str = Form(...), folder: str = Form(""), kind: str = Form("")) -> dict:
    base = Path(name.replace("\\", "/")).name.strip()
    added = PLUGIN_KIND.fullmatch(kind) and base.lower().endswith(f".{kind}")
    if base.startswith(".") or not EXPORT_NAME.match(f"{base[:-len(kind)]}json" if added else base):
        raise HTTPException(status_code=400, detail="Invalid export file name.")
    root = config.exports_dir()
    sub = folder.strip()
    if sub and not EXPORT_FOLDER.match(sub):
        raise HTTPException(status_code=400, detail="Invalid export folder name.")
    # Layers to Files (30.1): the files of one export share a folder inside the exports folder.
    folder = root / sub if sub else root
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / base
    number = 2
    while target.exists():
        target = folder / f"{Path(base).stem} {number}{Path(base).suffix}"
        number += 1
    from app.routers.projects import _write_atomic
    _write_atomic(target, file.file.read())
    return {"path": str(target)}


@router.post("/export-beside")
def export_beside(request: Request, file: UploadFile = File(...), name: str = Form(...), document: str = Form(...), folder: str = Form(...)) -> dict:
    """Image Assets on save (the Generator): a file written into `folder` beside the saved document, replacing the file of that name."""
    from app.routers.projects import _disk_path, _local, _write_atomic
    _local(request)
    doc = _disk_path(document, (".fvd", ".fmv", ".formvis", ".psd", ".psb", ".ora", ".png", ".jpg", ".jpeg", ".webp", ".tif", ".tiff"), False)
    base = Path(name.replace("\\", "/")).name.strip()
    if base.startswith(".") or not EXPORT_NAME.match(base):
        raise HTTPException(status_code=400, detail="Invalid export file name.")
    sub = folder.strip()
    if not EXPORT_FOLDER.match(sub):
        raise HTTPException(status_code=400, detail="Invalid export folder name.")
    target_dir = doc.parent / sub
    target_dir.mkdir(parents=True, exist_ok=True)
    target = target_dir / base
    _write_atomic(target, file.file.read())
    return {"path": str(target)}


#: What a file chosen in the desktop app's panels may be (1.87.0): projects, and every picture formvis reads or writes. The window's own lists are PROJECT_ACCEPT and IMAGE_ACCEPT in frontend/src/io/images.ts.
DISK_KINDS = (".fvd", ".fmv", ".formvis", ".canvasor", ".comp", ".zip", ".psd", ".psb", ".psdt", ".ora", ".kra", ".krz", ".pdn", ".af", ".afphoto", ".afdesign", ".afpub", ".png", ".jpg", ".jpeg",
              ".webp", ".avif", ".gif", ".bmp", ".tif", ".tiff", ".heic", ".heif", ".hif", ".qoi", ".tga", ".icb", ".vda", ".vst", ".ico", ".cur", ".pcx", ".xpm", ".pbm", ".pgm", ".ppm",
              ".pnm", ".pam", ".pfm", ".exr", ".hdr", ".dpx", ".cin", ".dds", ".wbmp", ".fits", ".fit", ".fts", ".svg", ".svgz", ".fpth", ".pdf", ".dng", ".cr2", ".cr3", ".crw", ".nef", ".nrw",
              ".arw", ".srf", ".sr2", ".raf", ".orf", ".rw2", ".pef", ".srw", ".x3f", ".3fr", ".iiq", ".rwl", ".mrw", ".kdc", ".dcr", ".erf", ".mef", ".mos",
              ".abr", ".aco", ".ase", ".grd", ".ggr", ".pat", ".csh", ".cdr", ".cmx")
OUTPUT_KINDS = tuple(f".{t}" for t in EXPORT_TYPES)


@router.post("/read-path")
def read_path(request: Request, path: str = Form(...), kinds: str = Form("")) -> Response:
    """A file chosen in the desktop app's open panel, Open Recent or Home (1.87.0), sent back to the window to open.
    `kinds` names further endings (".cube,.act") the window takes there: a plug-in's format, or what another picker of
    the window was opened for."""
    from app.routers.projects import _disk_path, _local
    _local(request)
    more = tuple(k for k in (x.strip().lower() for x in kinds.split(",")) if re.fullmatch(r"\.[a-z0-9]{1,12}", k))
    target = _disk_path(path, (*DISK_KINDS, *more), True)
    if target.stat().st_size > 2 * 1024 * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"{target.name} is larger than 2 GB.")
    return Response(target.read_bytes(), media_type="application/octet-stream", headers={"X-Name": quote(target.name)})


@router.post("/write-path")
def write_path(request: Request, file: UploadFile = File(...), path: str = Form(...), kind: str = Form("")) -> dict:
    """An export written where the person chose in the desktop app's save panel (1.87.0), replacing a file there (the
    panel has already asked)."""
    from app.routers.projects import _disk_path, _local, _write_atomic
    _local(request)
    target = _disk_path(path, (*OUTPUT_KINDS, f".{kind}") if PLUGIN_KIND.fullmatch(kind) else OUTPUT_KINDS, False)
    try:
        _write_atomic(target, file.file.read())
    except OSError as exc:
        raise HTTPException(status_code=400, detail=f"formvis could not write {target.name}: {exc.strerror or exc}.") from exc
    return {"path": str(target), "size": target.stat().st_size}


@router.post("/stat")
def stat_paths(request: Request, paths: list[str] = Body(default=[], embed=True)) -> list[dict]:
    """Size and modification time of files on this computer (1.87.1), for Home's recent files; a missing file says so."""
    from app.routers.projects import _local
    _local(request)
    out = []
    for raw in paths[:200]:
        path = Path(os.path.expanduser(str(raw)))
        try:
            st = path.stat() if path.is_absolute() and path.is_file() else None
        except OSError:
            st = None
        out.append({"path": str(raw), "exists": st is not None, "size": st.st_size if st else 0, "modified": st.st_mtime if st else 0})
    return out


@router.get("/outputs")
def outputs() -> list[dict]:
    """The exports folder's files, newest first (1.87.0), for Home's Outputs; one folder level down (Layers to Files)."""
    root = config.exports_dir()
    found = []
    for path in [*root.glob("*"), *root.glob("*/*")]:
        if path.is_file() and path.suffix.lower() in OUTPUT_KINDS and not path.name.startswith("."):
            st = path.stat()
            found.append({"name": path.name, "path": str(path), "modified": st.st_mtime, "size": st.st_size, "kind": path.suffix[1:].upper()})
    return sorted(found, key=lambda f: f["modified"], reverse=True)[:200]
