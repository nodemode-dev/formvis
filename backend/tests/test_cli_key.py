"""The command line's key: the engine writes a new one on each start into a file only this user can read, the
command line sends it, and only a request carrying it skips the Ask question for convert_file and run_command."""
import os
import stat
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core import cli_key, config, window_key
from app.main import app
from app.routers import mcp as M
from app.services import agents

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "setup"))
import cli  # noqa: E402

BASE = "http://127.0.0.1:8190"


class Asked:
    def __init__(self, headers: dict):
        self.headers = {k.lower(): v for k, v in headers.items()}


@pytest.fixture(autouse=True)
def no_key_left():
    yield
    cli_key.revoke()


def test_each_issue_writes_a_new_key_only_this_user_can_read(tmp_path):
    first = cli_key.issue(tmp_path)
    second = cli_key.issue(tmp_path)
    assert first and second and first != second
    target = tmp_path / cli_key.FILE_NAME
    assert target.read_text() == second
    if os.name == "posix":
        assert stat.S_IMODE(target.stat().st_mode) == 0o600
    assert cli_key.valid(second) and not cli_key.valid(first) and not cli_key.valid("") and not cli_key.valid(None)


def test_a_file_already_there_is_replaced_and_never_written_through(tmp_path):
    outside = tmp_path / "outside.txt"
    outside.write_text("keep")
    target = tmp_path / cli_key.FILE_NAME
    target.symlink_to(outside)
    value = cli_key.issue(tmp_path)
    assert outside.read_text() == "keep"
    assert not target.is_symlink() and target.read_text() == value


def test_no_key_when_the_file_cannot_be_made(tmp_path):
    missing = tmp_path / "not-a-folder"
    assert cli_key.issue(missing) is None
    assert not cli_key.valid("anything")


def test_the_engine_rotates_the_key_on_each_start_and_removes_it_on_stop(tmp_path, monkeypatch):
    monkeypatch.setenv("FORMVIS_DATA_DIR", str(tmp_path))
    target = tmp_path / cli_key.FILE_NAME
    with TestClient(app, base_url=BASE):
        first = target.read_text()
        assert cli_key.valid(first)
    assert not target.exists() and not cli_key.valid(first)
    with TestClient(app, base_url=BASE):
        assert target.read_text() != first


def test_only_the_key_marks_a_call_as_the_command_lines(tmp_path):
    value = cli_key.issue(tmp_path)
    named = {"X-Formvis-Client": "formvis-cli"}
    assert not M._from_cli(Asked(named), {}, None)
    assert not M._from_cli(Asked({**named, cli_key.HEADER: "x" * 43}), {}, None)
    assert M._from_cli(Asked({cli_key.HEADER: value}), {}, None)
    assert not M._from_cli(Asked({cli_key.HEADER: value}), {"clientInfo": {"name": "formvis-cli"}}, None)
    assert not M._from_cli(Asked({cli_key.HEADER: value}), {}, "a-session")


def _convert(c, src, dst, extra: dict):
    body = {"jsonrpc": "2.0", "id": 7, "method": "tools/call", "params": {"name": "convert_file", "arguments": {"path": str(src), "output_path": str(dst), "overwrite": True}}}
    return c.post("/mcp", json=body, headers={"X-Formvis-Client": "formvis-cli", **extra}).json()["result"]


def test_a_name_alone_is_asked_and_the_key_is_not(tmp_path, monkeypatch):
    from PIL import Image

    data = tmp_path / "data"
    monkeypatch.setenv("FORMVIS_DATA_DIR", str(data))
    monkeypatch.setattr(M, "_live", lambda: False)
    monkeypatch.setattr(agents, "policy_of", lambda client: "ask")
    monkeypatch.setattr(agents, "admit", lambda client: None)
    src, dst = tmp_path / "in.png", tmp_path / "out.jpg"
    Image.new("RGB", (4, 3), (200, 10, 10)).save(src)
    dst.write_bytes(b"old")
    with TestClient(app, base_url=BASE, headers={window_key.HEADER: window_key.KEY}) as c:
        named = _convert(c, src, dst, {})
        assert named["isError"] and "no formvis window is open" in named["content"][0]["text"]
        assert dst.read_bytes() == b"old"
        keyed = _convert(c, src, dst, {"X-Formvis-Cli-Key": (data / cli_key.FILE_NAME).read_text()})
        assert not keyed.get("isError"), keyed
        assert dst.read_bytes()[:2] == b"\xff\xd8"


def test_the_command_line_finds_the_data_folder_the_engine_uses(tmp_path, monkeypatch):
    for name in ("FORMVIS_DATA_DIR", "FORMVIS_PORTABLE"):
        monkeypatch.delenv(name, raising=False)
    home = tmp_path / "home"
    home.mkdir()
    monkeypatch.setenv("HOME", str(home))
    monkeypatch.setenv("USERPROFILE", str(home))
    monkeypatch.setenv("APPDATA", str(home / "AppData" / "Roaming"))
    monkeypatch.setenv("XDG_DATA_HOME", str(home / ".local" / "share"))
    assert cli.data_folder() == config.data_dir()
    (home / "Formvis").mkdir()
    assert cli.data_folder() == config.data_dir() == home / "Formvis"
    monkeypatch.setenv("FORMVIS_DATA_DIR", str(tmp_path / "chosen"))
    assert cli.data_folder() == config.data_dir()


def test_the_command_line_sends_the_key_it_reads(tmp_path, monkeypatch):
    monkeypatch.setenv("FORMVIS_DATA_DIR", str(tmp_path))
    value = cli_key.issue(tmp_path)
    assert cli.headers()[cli.KEY_HEADER] == value
    monkeypatch.setattr(cli, "URL", "http://192.0.2.1:8190")
    assert cli.KEY_HEADER not in cli.headers()
    monkeypatch.setattr(cli, "URL", BASE)
    (tmp_path / cli_key.FILE_NAME).unlink()
    (tmp_path / cli_key.FILE_NAME).write_text("not a key\n")
    assert cli.KEY_HEADER not in cli.headers()


def test_a_risky_command_through_tool_call_still_needs_yes(monkeypatch):
    sent = []
    monkeypatch.setattr(cli, "call", lambda method, path, body=None: (200, {"risky": True}))
    monkeypatch.setattr(cli, "tool", lambda name, args: sent.append(name) or (True, "", {}))
    with pytest.raises(RuntimeError, match="--yes"):
        cli.serve_request("tool.call", {"name": "run_command", "arguments": {"id": "file.revert"}}, None)
    assert sent == []
    cli.serve_request("tool.call", {"name": "run_command", "arguments": {"id": "file.revert"}, "yes": True}, None)
    assert sent == ["run_command"]


def test_the_command_line_reads_the_data_folder_set_in_the_engine_env_file(tmp_path, monkeypatch):
    for name in ("FORMVIS_DATA_DIR", "FORMVIS_PORTABLE"):
        monkeypatch.delenv(name, raising=False)
    root = tmp_path / "repo"
    (root / "backend").mkdir(parents=True)
    chosen = tmp_path / "chosen"
    (root / "backend" / ".env").write_text(f"# local settings\nFORMVIS_PORTABLE=\nFORMVIS_DATA_DIR = {chosen}\n", encoding="utf-8")
    monkeypatch.setattr(cli, "ROOT", root)
    assert cli.data_folder() == chosen
    monkeypatch.setenv("FORMVIS_DATA_DIR", str(tmp_path / "from-env"))
    assert cli.data_folder() == tmp_path / "from-env"
    monkeypatch.delenv("FORMVIS_DATA_DIR")
    (root / "backend" / ".env").write_text("FORMVIS_PORTABLE=1\n", encoding="utf-8")
    assert cli.data_folder() == root / "backend" / "FormvisData"
