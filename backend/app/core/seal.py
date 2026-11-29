import hashlib
import hmac
import json
import re
import secrets

SERVICE = "formvis"
ACCOUNT = "agents-seal"
FIELD = "seal"
VERSION_FIELD = "sealVersion"
VERSION = 2
SEALED = ("policies", "allowed", "limits", "blocked", VERSION_FIELD)
EARLIER = ("policies", "allowed", "limits")
_MARK = re.compile(r"[0-9a-f]{64}")
_CACHE: dict = {"tried": False, "available": False, "key": None, "recorded": False}


def reset() -> None:
    _CACHE.update(tried=False, available=False, key=None, recorded=False)


def _item(key_hex: str, recorded: bool) -> str:
    """The keychain item: the key in hex, followed by `:v2` once a versioned file has been sealed. The key and the record
    are one item, so neither can be changed without the other. An item with no `:` is the layout from before the record
    and reads as not recorded; anything after a `:` reads as recorded."""
    return f"{key_hex}:v{VERSION}" if recorded else key_hex


def _parse(stored) -> tuple[bytes | None, bool]:
    """The key and whether a versioned file was sealed. An item that is there but is not a key in hex reads as no key
    and recorded, so a damaged item leaves every stored choice broken rather than turning the seal off."""
    if not stored:
        return None, False
    if not isinstance(stored, str):
        return None, True
    key_hex, colon, _ = stored.partition(":")
    try:
        key = bytes.fromhex(key_hex) if key_hex else None
    except ValueError:
        return None, True
    return (key or None), bool(colon) or key is None


def _load(create: bool) -> bytes | None:
    if _CACHE["tried"] and (_CACHE["key"] is not None or not _CACHE["available"] or not create):
        return _CACHE["key"]
    _CACHE["tried"] = True
    try:
        import keyring
        from keyring.backends import fail, null

        if isinstance(keyring.get_keyring(), (fail.Keyring, null.Keyring)):
            raise RuntimeError("no keychain")
        key, recorded = _parse(keyring.get_password(SERVICE, ACCOUNT))
        if key is None and create:
            keyring.set_password(SERVICE, ACCOUNT, _item(secrets.token_hex(32), recorded))
            key, again = _parse(keyring.get_password(SERVICE, ACCOUNT))
            recorded = recorded or again
    except Exception:
        _CACHE.update(available=False, key=None, recorded=False)
        return None
    _CACHE.update(available=True, key=key, recorded=_CACHE["recorded"] or recorded)
    return key


def _record() -> None:
    """Notes in the keychain item, beside the key, that a versioned file has been sealed (an item in the earlier layout
    gains the mark here). It is kept in memory even when the keychain refuses the write, with the key and the keychain
    still in use, so this session never reads the earlier format again either."""
    if _CACHE["recorded"]:
        return
    _CACHE["recorded"] = True
    key = _CACHE["key"]
    if key is None:
        return
    try:
        import keyring

        keyring.set_password(SERVICE, ACCOUNT, _item(key.hex(), True))
    except Exception:
        return



def available() -> bool:
    _load(False)
    return _CACHE["available"]


def digest(values: dict, key: bytes, fields: tuple = SEALED) -> str:
    body = json.dumps({k: values.get(k) for k in fields}, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hmac.new(key, body.encode("utf-8"), hashlib.sha256).hexdigest()


def _roots_kept(limits) -> bool:
    """Whether the stored folders are a list the loader keeps as it is: 1 to 32 folder paths, none of them blank."""
    roots = limits.get("roots") if isinstance(limits, dict) else None
    return isinstance(roots, list) and 0 < len(roots) <= 32 and all(isinstance(r, str) and r.strip() for r in roots)


def loosened(values: dict) -> bool:
    """Whether unsealed values would let more through than the restrictive ones: anything allowed, an allow policy,
    outside agents not blocked (false or missing), or folders that are empty (anywhere) or that the loader would change."""
    policies = values.get("policies") if isinstance(values.get("policies"), dict) else {}
    return (values.get("allowed") is True or any(v == "allow" for v in policies.values()) or values.get("blocked") is not True
            or not _roots_kept(values.get("limits")))


def _matches(mark: str, values: dict, key: bytes, fields: tuple) -> bool:
    return hmac.compare_digest(mark.encode("ascii"), digest(values, key, fields).encode("ascii"))


def check(stored: dict) -> str:
    """ok, earlier (a file in the format from before the seal carried a version, to be sealed again; its blocked and
    allowed values are not covered by that seal), unsealed (no seal, no seal key yet, no versioned file sealed before and
    nothing loosened, so the values stand), broken (a seal that does not match, is not a 64 character hex mark, or has a
    version other than this one; a version with no seal; no seal once a seal key exists or a versioned file was sealed;
    no seal on loosened values; or the earlier format after a versioned file was sealed), or unavailable (no keychain:
    the values stand). A file that carries a version is only ever checked against the current seal, so it can not be
    passed off as the earlier format."""
    key = _load(False)
    if not _CACHE["available"]:
        return "unavailable"
    if not isinstance(stored, dict):
        return "broken"
    mark = stored.get(FIELD)
    versioned = VERSION_FIELD in stored
    if mark is None or mark == "":
        return "broken" if versioned or key is not None or _CACHE["recorded"] or loosened(stored) else "unsealed"
    if key is None or not isinstance(mark, str) or not _MARK.fullmatch(mark):
        return "broken"
    if versioned:
        version = stored.get(VERSION_FIELD)
        current = isinstance(version, int) and not isinstance(version, bool) and version == VERSION
        if not (current and _matches(mark, stored, key, SEALED)):
            return "broken"
        _record()
        return "ok"
    if _CACHE["recorded"]:
        return "broken"
    return "earlier" if _matches(mark, stored, key, EARLIER) else "broken"


def sign(values: dict) -> dict:
    key = _load(True)
    if key is None:
        return {k: v for k, v in values.items() if k not in (FIELD, VERSION_FIELD)}
    _record()
    versioned = {**{k: v for k, v in values.items() if k != FIELD}, VERSION_FIELD: VERSION}
    return {**versioned, FIELD: digest(versioned, key)}
