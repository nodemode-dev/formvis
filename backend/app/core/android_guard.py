"""What the Android engine cannot carry (contract C5, group B).

Chaquopy publishes numpy and Pillow for Python 3.13 on arm64-v8a, and setup/android_wheels.py builds pydantic-core. OpenCV,
ONNX Runtime, rawpy, psd-tools, OpenEXR, pillow-heif and onnx have no Android build for this Python, so the features
that need them are off on Android: each missing package is held by a placeholder module, the engine imports as it does
on the desktop, and a call into a placeholder stops with NotOnAndroid, which the engine answers with a plain 501
saying what is not available. `available(name)` says whether the real package is there."""
import importlib.util
import sys
import types

FEATURES = {
    "cv2": "OpenCV (panorama merge, raw development, the local models' image steps)",
    "onnxruntime": "the local models (Select Subject, Remove Background, Selection-Aware Fill's model, upscaling)",
    "onnx": "the style presets' models",
    "rawpy": "camera raw files",
    "psd_tools": "CMYK PSD files",
    "OpenEXR": "multi-part OpenEXR files",
    "pillow_heif": "HEIC and HEIF pictures",
}
MESSAGE = "Not available on Android: {what} need a package that has no Android build."
_HELD: set[str] = set()


class NotOnAndroid(ImportError):
    """A feature reached a package the Android app does not carry."""


class _Placeholder(types.ModuleType):
    def __getattr__(self, attr: str):
        if attr.startswith("__") and attr.endswith("__"):
            raise AttributeError(attr)
        raise NotOnAndroid(MESSAGE.format(what=FEATURES.get(self.__name__, self.__name__)))


def available(name: str) -> bool:
    """True when the real package `name` can be imported here."""
    if name in _HELD:
        return False
    return importlib.util.find_spec(name) is not None


def hold_missing() -> list[str]:
    """Puts a placeholder in place of each package in FEATURES that is not installed; the names it held."""
    held = []
    for name in FEATURES:
        if name in sys.modules or importlib.util.find_spec(name) is not None:
            continue
        sys.modules[name] = _Placeholder(name)
        _HELD.add(name)
        held.append(name)
    return held


def install_handler(app) -> None:
    """Answers NotOnAndroid with 501 and its message, so the window shows it as it shows any engine error."""
    from fastapi.responses import JSONResponse

    async def refused(_request, exc: NotOnAndroid):
        return JSONResponse({"detail": str(exc)}, status_code=501)

    app.add_exception_handler(NotOnAndroid, refused)
