import hashlib
import hmac
import json
import secrets

SERVICE = "formvis"
ACCOUNT = "agents-seal"
FIELD = "seal"
SEALED = ("policies", "allowed", "limits", "blocked")
EARLIER = ("policies", "allowed", "limits")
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


def check(stored: dict) -> str:
    """ok, earlier (sealed before Blocked was, to be sealed again), unsealed (no seal and nothing loosened, so the
    values stand), broken (a seal that does not match, or no seal on loosened values), or unavailable (no keychain: the
    values stand)."""
    key = _load(False)
    if not _CACHE["available"]:
        return "unavailable"
    mark = stored.get(FIELD)
    if key is not None and isinstance(mark, str):
        if hmac.compare_digest(mark, digest(stored, key)):
            return "ok"
        if hmac.compare_digest(mark, digest(stored, key, EARLIER)):
            return "earlier"
    if isinstance(mark, str) and mark:
        return "broken"
    return "broken" if loosened(stored) else "unsealed"


def sign(values: dict) -> dict:
    key = _load(True)
    if key is None:
        return {k: v for k, v in values.items() if k != FIELD}
    return {**values, FIELD: digest(values, key)}
