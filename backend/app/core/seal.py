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
_CACHE: dict = {"tried": False, "available": False, "key": None}


def reset() -> None:
    _CACHE.update(tried=False, available=False, key=None)


def _load(create: bool) -> bytes | None:
    if _CACHE["tried"] and (_CACHE["key"] is not None or not _CACHE["available"] or not create):
        return _CACHE["key"]
    _CACHE["tried"] = True
    try:
        import keyring
        from keyring.backends import fail, null

        if isinstance(keyring.get_keyring(), (fail.Keyring, null.Keyring)):
            raise RuntimeError("no keychain")
        stored = keyring.get_password(SERVICE, ACCOUNT)
        if not stored and create:
            keyring.set_password(SERVICE, ACCOUNT, secrets.token_hex(32))
            stored = keyring.get_password(SERVICE, ACCOUNT)
        key = bytes.fromhex(stored) if stored else None
    except Exception:
        _CACHE.update(available=False, key=None)
        return None
    _CACHE.update(available=True, key=key)
    return key


def available() -> bool:
    _load(False)
    return _CACHE["available"]


def digest(values: dict, key: bytes, fields: tuple = SEALED) -> str:
    body = json.dumps({k: values.get(k) for k in fields}, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hmac.new(key, body.encode("utf-8"), hashlib.sha256).hexdigest()


def loosened(values: dict) -> bool:
    policies = values.get("policies") if isinstance(values.get("policies"), dict) else {}
    return values.get("allowed") is True or any(v == "allow" for v in policies.values())


def _matches(mark: str, values: dict, key: bytes, fields: tuple) -> bool:
    return hmac.compare_digest(mark.encode("ascii"), digest(values, key, fields).encode("ascii"))


def check(stored: dict) -> str:
    """ok, earlier (a file in the format from before the seal carried a version, to be sealed again), unsealed (no seal
    and nothing loosened, so the values stand), broken (a seal that does not match, is not a 64 character hex mark, or
    has a version other than this one; a version with no seal; or no seal on loosened values), or unavailable (no
    keychain: the values stand). A file that carries a version is only ever checked against the current seal, so it can
    not be passed off as the earlier format."""
    key = _load(False)
    if not _CACHE["available"]:
        return "unavailable"
    if not isinstance(stored, dict):
        return "broken"
    mark = stored.get(FIELD)
    versioned = VERSION_FIELD in stored
    if mark is None or mark == "":
        return "broken" if versioned or loosened(stored) else "unsealed"
    if key is None or not isinstance(mark, str) or not _MARK.fullmatch(mark):
        return "broken"
    if versioned:
        version = stored.get(VERSION_FIELD)
        current = isinstance(version, int) and not isinstance(version, bool) and version == VERSION
        return "ok" if current and _matches(mark, stored, key, SEALED) else "broken"
    return "earlier" if _matches(mark, stored, key, EARLIER) else "broken"


def sign(values: dict) -> dict:
    key = _load(True)
    if key is None:
        return {k: v for k, v in values.items() if k not in (FIELD, VERSION_FIELD)}
    versioned = {**{k: v for k, v in values.items() if k != FIELD}, VERSION_FIELD: VERSION}
    return {**versioned, FIELD: digest(versioned, key)}
