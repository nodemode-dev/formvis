import contextlib
import json

import pytest
from starlette.websockets import WebSocketDisconnect

from app.core import seal, window_key


def _write_operations(app):
    for path, item in app.openapi()["paths"].items():
        for method in item:
            if method.upper() not in ("GET", "HEAD", "OPTIONS"):
                yield method.upper(), path


def test_every_write_route_needs_the_window_key_unless_it_is_on_the_open_list(bare):
    from app.main import app

    answered = []
    for method, path in _write_operations(app):
        if path in window_key.OPEN:
            continue
        url = path
        for part in [p for p in path.split("/") if p.startswith("{")]:
            url = url.replace(part, "x")
        res = bare.request(method, url)
        if res.status_code != 403:
            answered.append(f"{method} {path} {res.status_code}")
        else:
            assert res.json() == {"detail": window_key.REFUSED}
    assert answered == []


def test_the_open_list_is_short_and_named():
    assert window_key.OPEN == ("/mcp", "/api/window/key", "/api/merge/panorama", "/api/merge/hdr")


def test_the_development_bootstrap_answers_once(bare, monkeypatch):
    monkeypatch.setitem(window_key.STATE, "claimed", False)
    monkeypatch.setitem(window_key.STATE, "secondClaim", False)
    first = bare.post("/api/window/key")
    assert first.status_code == 200 and first.json()["key"] == window_key.KEY
    assert bare.post("/api/window/key").status_code == 409
    assert bare.get("/api/window/key").json() == {"claimed": True, "secondClaim": True, "packaged": False}


def test_packaged_mode_has_no_bootstrap(bare, monkeypatch):
    monkeypatch.setenv(window_key.STDOUT_ENV, "1")
    monkeypatch.setitem(window_key.STATE, "claimed", False)
    assert bare.post("/api/window/key").status_code == 404
    assert window_key.STATE["claimed"] is False


def test_approval_policy_and_the_bridge_poll_need_the_key(bare, client):
    assert bare.post("/api/agents/approve", json={"id": "1", "allow": True}).status_code == 403
    assert bare.post("/api/agents/policy", json={"client": "x", "policy": "allow"}).status_code == 403
    assert bare.get("/api/agents").status_code == 403
    assert bare.get("/api/mcp/bridge/next?allowed=1").status_code == 403
    assert client.post("/api/agents/approve", json={"id": "1", "allow": True}).status_code == 404
    assert client.get("/api/agents").status_code == 200


@pytest.mark.parametrize("first", [None, {"type": "key", "key": "wrong"}])
def test_a_socket_without_the_key_gets_nothing(bare, first, monkeypatch):
    monkeypatch.setattr(window_key, "SOCKET_WAIT", 0.5)
    with pytest.raises(WebSocketDisconnect) as closed:
        with bare.websocket_connect("/api/agents/stream", headers={"host": "127.0.0.1:8190"}) as ws:
            if first is not None:
                ws.send_text(json.dumps(first))
            ws.receive_text()
    assert closed.value.code == 4403


def test_a_socket_with_the_key_is_the_window(bare):
    with bare.websocket_connect("/api/agents/stream", headers={"host": "127.0.0.1:8190"}) as ws:
        ws.send_text(json.dumps({"type": "key", "key": window_key.KEY}))
        assert json.loads(ws.receive_text())["type"] == "state"


def test_each_claude_tab_has_its_own_token_and_it_dies_with_the_tab():
    from app.services import agents

    one, two = agents.issue_inapp(), agents.issue_inapp()
    assert one != two and agents.is_inapp(one) and agents.is_inapp(two)
    agents.revoke_inapp(one)
    assert not agents.is_inapp(one) and agents.is_inapp(two)
    agents.revoke_inapp(two)


class _Memory:
    priority = 1

    def __init__(self):
        self.store = {}

    def get_password(self, service, username):
        return self.store.get((service, username))

    def set_password(self, service, username, password):
        self.store[(service, username)] = password


@contextlib.contextmanager
def _memory_seal():
    import keyring
    from keyring.backend import KeyringBackend

    class Memory(_Memory, KeyringBackend):
        pass

    previous = keyring.get_keyring()
    keyring.set_keyring(Memory())
    seal.reset()
    try:
        yield
    finally:
        keyring.set_keyring(previous)
        seal.reset()


def _reload_clean(agents, folder):
    for name in ("agents.json",):
        target = folder / name
        if target.exists():
            target.unlink()
    agents._limits.update(text_chars=200_000, image_bytes=12 * 1024 * 1024)
    _reload(agents)


def _reload(agents):
    agents._loaded = False
    agents._policies.clear()
    agents._stored["allowed"] = None
    agents._stored["blocked"] = False
    agents._limits["roots"] = []
    agents._seal["state"] = "unsealed"
    agents._load()


def test_a_hand_edit_of_the_stored_choice_is_caught(tmp_path, monkeypatch):
    import keyring
    from keyring.backend import KeyringBackend

    from app.services import agents

    class Memory(_Memory, KeyringBackend):
        pass

    monkeypatch.setenv("FORMVIS_DATA_DIR", str(tmp_path))
    previous = keyring.get_keyring()
    keyring.set_keyring(Memory())
    seal.reset()
    try:
        agents.set_policy("Codex", "allow")
        _reload(agents)
        assert agents.state()["seal"] == "ok" and agents.policy_of("Codex") == "allow"
        stored = json.loads((tmp_path / "agents.json").read_text())
        stored["policies"]["Cursor"] = "allow"
        (tmp_path / "agents.json").write_text(json.dumps(stored))
        _reload(agents)
        state = agents.state()
        assert state["sealBroken"] is True and agents.policy_of("Cursor") == "ask" and agents.policy_of("Codex") == "ask"
    finally:
        keyring.set_keyring(previous)
        seal.reset()
        _reload(agents)


def test_with_no_keychain_the_stored_choice_stands(tmp_path, monkeypatch):
    import keyring
    from keyring.backends import fail

    from app.services import agents

    monkeypatch.setenv("FORMVIS_DATA_DIR", str(tmp_path))
    previous = keyring.get_keyring()
    keyring.set_keyring(fail.Keyring())
    seal.reset()
    try:
        (tmp_path / "agents.json").write_text(json.dumps({"policies": {"Cursor": "allow"}}))
        _reload(agents)
        assert agents.state()["seal"] == "unavailable" and agents.policy_of("Cursor") == "allow"
    finally:
        keyring.set_keyring(previous)
        seal.reset()
        _reload(agents)


def _with_memory_keychain(test):
    def run(tmp_path, monkeypatch):
        import keyring
        from keyring.backend import KeyringBackend

        from app.services import agents

        class Memory(_Memory, KeyringBackend):
            pass

        monkeypatch.setenv("FORMVIS_DATA_DIR", str(tmp_path))
        previous = keyring.get_keyring()
        keyring.set_keyring(Memory())
        seal.reset()
        try:
            test(agents, tmp_path / "agents.json")
        finally:
            keyring.set_keyring(previous)
            seal.reset()
            _reload(agents)
    return run


def _edit(path, change):
    stored = json.loads(path.read_text())
    change(stored)
    path.write_text(json.dumps(stored))


@_with_memory_keychain
def test_a_hand_edit_that_lifts_blocked_is_caught(agents, path):
    agents.set_blocked(True)
    _reload(agents)
    assert agents.state()["seal"] == "ok" and agents.state()["blocked"] is True
    _edit(path, lambda s: s.update(blocked=False))
    _reload(agents)
    assert agents.state()["sealBroken"] is True


@_with_memory_keychain
def test_a_hand_edit_of_the_agent_folders_is_caught(agents, path):
    agents.set_limits({"roots": [str(path.parent / "work")]})
    _reload(agents)
    assert agents.state()["seal"] == "ok"
    _edit(path, lambda s: s["limits"].update(roots=[]))
    _reload(agents)
    assert agents.state()["sealBroken"] is True


def _as_written_before_versions(path):
    """Turns the stored choice into one sealed in the earlier format, by a keychain that never sealed a versioned file."""
    import keyring

    key = seal._load(False)
    keyring.get_keyring().store[(seal.SERVICE, seal.ACCOUNT)] = key.hex()
    seal.reset()
    _edit(path, lambda s: (s.pop(seal.VERSION_FIELD), s.update(seal=seal.digest(s, key, seal.EARLIER))))
    return key


@_with_memory_keychain
def test_a_choice_sealed_before_blocked_was_sealed_stands_and_is_sealed_again(agents, path):
    agents.set_policy("Codex", "allow")
    key = _as_written_before_versions(path)
    _reload(agents)
    assert agents.state()["seal"] == "ok" and agents.policy_of("Codex") == "allow"
    resealed = json.loads(path.read_text())
    assert resealed[seal.VERSION_FIELD] == seal.VERSION and resealed["seal"] == seal.digest(resealed, key)


@_with_memory_keychain
def test_a_choice_in_the_earlier_format_keeps_blocked_and_allowed_restrictive(agents, path):
    agents.set_policy("Codex", "allow")
    key = _as_written_before_versions(path)
    _edit(path, lambda s: (s.update(blocked=False, allowed=True), s.update(seal=seal.digest(s, key, seal.EARLIER))))
    _reload(agents)
    state = agents.state()
    assert state["blocked"] is True and state["allowed"] is False and agents.policy_of("Codex") == "allow"
    resealed = json.loads(path.read_text())
    assert resealed["blocked"] is True and resealed["allowed"] is False and seal.check(resealed) == "ok"


@_with_memory_keychain
def test_the_earlier_format_is_refused_once_a_versioned_choice_was_sealed(agents, path):
    import keyring

    agents.set_policy("Codex", "allow")
    key = seal._load(False)
    assert keyring.get_keyring().store[(seal.SERVICE, seal.ACCOUNT)] == f"{key.hex()}:v{seal.VERSION}"
    _edit(path, lambda s: (s.pop(seal.VERSION_FIELD), s.update(seal=seal.digest(s, key, seal.EARLIER))))
    seal.reset()
    _reload(agents)
    state = agents.state()
    assert state["sealBroken"] is True and state["blocked"] is True and state["allowed"] is False
    assert agents.policy_of("Codex") == "ask"


@_with_memory_keychain
def test_a_choice_with_its_seal_removed_is_broken_once_a_seal_key_exists(agents, path):
    agents.set_blocked(True)
    agents.set_limits({"roots": [str(path.parent / "work")]})
    _edit(path, lambda s: (s.pop(seal.FIELD), s.pop(seal.VERSION_FIELD)))
    _reload(agents)
    state = agents.state()
    assert state["sealBroken"] is True and state["blocked"] is True and state["allowed"] is False


RESTRICTIVE = {"policies": {"Codex": "ask"}, "allowed": None, "limits": {"roots": ["/work"]}, "blocked": True}


def test_an_unsealed_choice_is_broken_once_a_seal_key_exists():
    import keyring

    with _memory_seal():
        keyring.set_password(seal.SERVICE, seal.ACCOUNT, "ab" * 32)
        seal.reset()
        assert seal.check(RESTRICTIVE) == "broken"


def test_an_unsealed_choice_is_broken_once_a_versioned_choice_was_sealed():
    import keyring

    with _memory_seal():
        keyring.set_password(seal.SERVICE, seal.ACCOUNT, f":v{seal.VERSION}")
        seal.reset()
        assert seal.check(RESTRICTIVE) == "broken"
        signed = seal.sign(RESTRICTIVE)
        assert seal.check(signed) == "ok" and keyring.get_password(seal.SERVICE, seal.ACCOUNT).endswith(f":v{seal.VERSION}")


@pytest.mark.parametrize("change", [{"blocked": False}, {"blocked": None}, {"blocked": "yes"}, {"limits": {"roots": []}}, {"limits": {}},
                                    {"limits": {"roots": ["  "]}}, {"limits": {"roots": "/work"}}, {"limits": {"roots": ["/work", 3]}},
                                    {"limits": {"roots": [f"/w{i}" for i in range(33)]}}, {"limits": None}])
def test_an_unsealed_choice_that_lets_more_through_is_broken(change):
    with _memory_seal():
        assert seal.check(RESTRICTIVE) == "unsealed"
        assert seal.check({**RESTRICTIVE, **change}) == "broken"
        without_blocked = {k: v for k, v in RESTRICTIVE.items() if k != "blocked"}
        assert seal.check(without_blocked) == "broken"


def test_a_versioned_choice_that_checks_records_that_one_was_sealed():
    import keyring

    with _memory_seal():
        signed = seal.sign(RESTRICTIVE)
        store = keyring.get_keyring().store
        key_hex = seal._load(False).hex()
        assert store[(seal.SERVICE, seal.ACCOUNT)] == f"{key_hex}:v{seal.VERSION}"
        store[(seal.SERVICE, seal.ACCOUNT)] = key_hex
        seal.reset()
        assert seal.check(signed) == "ok" and store[(seal.SERVICE, seal.ACCOUNT)] == f"{key_hex}:v{seal.VERSION}"
        earlier = {k: v for k, v in signed.items() if k != seal.VERSION_FIELD}
        assert seal.check({**earlier, seal.FIELD: seal.digest(earlier, seal._load(False), seal.EARLIER)}) == "broken"


@_with_memory_keychain
def test_a_versioned_choice_is_never_read_in_the_earlier_format(agents, path):
    agents.set_policy("Codex", "allow")
    key = seal._load(False)
    _edit(path, lambda s: s.update(seal=seal.digest(s, key, seal.EARLIER)))
    _reload(agents)
    state = agents.state()
    assert state["sealBroken"] is True and state["blocked"] is True and agents.policy_of("Codex") == "ask"


@pytest.mark.parametrize("version", [1, 3, "2", True, None])
def test_a_seal_with_another_version_is_broken(version):
    with _memory_seal():
        signed = seal.sign({"policies": {"Codex": "allow"}, "allowed": None, "limits": {}, "blocked": False})
        assert signed[seal.VERSION_FIELD] == seal.VERSION and seal.check(signed) == "ok"
        assert seal.check({**signed, seal.VERSION_FIELD: version}) == "broken"
        assert seal.check({k: v for k, v in signed.items() if k != seal.FIELD}) == "broken"


@pytest.mark.parametrize("mark", ["\u00e9" * 64, "A" * 64, "0" * 63, "g" * 64, 12, ["x"], {"a": 1}, True])
def test_an_odd_seal_mark_is_broken_and_never_raises(mark):
    with _memory_seal():
        signed = seal.sign({"policies": {}, "allowed": None, "limits": {}, "blocked": False})
        assert seal.check({**signed, seal.FIELD: mark}) == "broken"
        earlier = {k: v for k, v in signed.items() if k != seal.VERSION_FIELD}
        assert seal.check({**earlier, seal.FIELD: mark}) == "broken"


@pytest.mark.parametrize("text", ["{not json", "[1, 2]", '"text"', '{"policies": ["allow"]}', '{"policies": {"Codex": "allow"}, "limits": []}',
                                  '{"seal": "\u00e9", "policies": {"Codex": "allow"}}', "\udcff"])
def test_a_stored_choice_that_cannot_be_read_or_checked_blocks_outside_agents(tmp_path, monkeypatch, text):
    from app.services import agents

    monkeypatch.setenv("FORMVIS_DATA_DIR", str(tmp_path))
    with _memory_seal():
        (tmp_path / "agents.json").write_text(text, encoding="utf-8", errors="surrogateescape")
        try:
            _reload(agents)
            state = agents.state()
            assert state["sealBroken"] is True and state["blocked"] is True and state["allowed"] is False
            assert agents.blocked() is True and agents.policy_of("Codex") == "ask"
        finally:
            _reload_clean(agents, tmp_path)


def test_no_stored_choice_is_a_first_start_with_the_defaults(tmp_path, monkeypatch):
    from app.services import agents

    monkeypatch.setenv("FORMVIS_DATA_DIR", str(tmp_path))
    with _memory_seal():
        _reload(agents)
        state = agents.state()
        assert state["sealBroken"] is False and state["blocked"] is False and state["allowed"] is None


def test_a_key_in_the_layout_before_the_record_still_seals_and_any_mark_reads_as_recorded():
    import keyring

    with _memory_seal():
        keyring.set_password(seal.SERVICE, seal.ACCOUNT, "ab" * 32)
        seal.reset()
        earlier = {k: v for k, v in RESTRICTIVE.items() if k != "blocked"}
        assert seal.check({**earlier, seal.FIELD: seal.digest(earlier, bytes.fromhex("ab" * 32), seal.EARLIER)}) == "earlier"
        keyring.set_password(seal.SERVICE, seal.ACCOUNT, "ab" * 32 + ":odd")
        seal.reset()
        assert seal.check({**earlier, seal.FIELD: seal.digest(earlier, bytes.fromhex("ab" * 32), seal.EARLIER)}) == "broken"
        assert seal._load(False) == bytes.fromhex("ab" * 32)


def test_when_the_record_cannot_be_written_the_seal_stays_on_and_the_earlier_format_is_refused():
    import keyring

    with _memory_seal():
        signed = seal.sign(RESTRICTIVE)
        key = seal._load(False)
        backend = keyring.get_keyring()
        backend.store[(seal.SERVICE, seal.ACCOUNT)] = key.hex()
        seal.reset()

        def refuse(service, username, password):
            raise RuntimeError("the keychain refused the write")

        backend.set_password = refuse
        assert seal.check(signed) == "ok"
        assert seal.available() is True and seal._load(False) == key
        earlier = {k: v for k, v in signed.items() if k != seal.VERSION_FIELD}
        assert seal.check({**earlier, seal.FIELD: seal.digest(earlier, key, seal.EARLIER)}) == "broken"
        assert seal.check({k: v for k, v in RESTRICTIVE.items()}) == "broken"


@pytest.mark.parametrize("item", ["not hex", "zz" * 32 + ":v2", ":", "ab" * 31 + "a"])
def test_a_damaged_keychain_item_keeps_the_seal_on_and_breaks_stored_choices(item):
    import keyring

    with _memory_seal():
        keyring.set_password(seal.SERVICE, seal.ACCOUNT, item)
        seal.reset()
        assert seal.available() is True and seal.check(RESTRICTIVE) == "broken"
        signed = seal.sign(RESTRICTIVE)
        assert seal.check(signed) == "ok"
        assert keyring.get_password(seal.SERVICE, seal.ACCOUNT).endswith(f":v{seal.VERSION}")
