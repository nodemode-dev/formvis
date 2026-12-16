"""Other agent programs in a terminal tab (DOCK_SPEC 2, contract C3): Codex, Cursor's agent, Antigravity (agy), Grok Build (grok),
OpenCode (opencode) and Ollama (ollama), offered as dock tabs only when found on this computer. Each tab gets its own in-app token
in the child's environment (FORMVIS_INAPP_TOKEN, with FORMVIS_MCP_URL beside it), never on its command line, and the token dies
with the tab. Antigravity, Grok Build and OpenCode read their MCP servers from a file, so their tabs also get the entry formvis_tab
in their own working folder, taken out again when the tab closes. An Ollama tab runs the model chosen for the Ollama provider in
Preferences (or the first one Ollama has) and gets no tools; with the program missing but a server answering at the provider's
address, the status says so."""

from __future__ import annotations

import json
import os
import subprocess
import threading
import time
from pathlib import Path

from app.core import config
from app.services import agent_lookup, agents, claude_code, llm, providers, terminal

PROGRAMS = {
    "codex": {"bin": "codex", "title": "Codex", "install": agent_lookup.install("codex")},
    "cursor": {"bin": "cursor-agent", "title": "Cursor", "install": agent_lookup.install("cursor")},
    "antigravity": {"bin": "agy", "title": "Antigravity", "install": agent_lookup.install("antigravity")},
    "grok": {"bin": "grok", "title": "Grok Build", "install": agent_lookup.install("grok")},
    "opencode": {"bin": "opencode", "title": "OpenCode", "install": agent_lookup.install("opencode")},
    "ollama": {"bin": "ollama", "title": "Ollama", "install": agent_lookup.install("ollama")},
}
TABS = ("codex", "cursor", "antigravity", "grok", "opencode", "ollama")
FILE_KINDS = ("antigravity", "grok", "opencode")
TAB_ENTRY = "formvis_tab"
TAB_HEADER = "x-formvis-inapp"
OPENCODE_SCHEMA = "https://opencode.ai/config.json"


def find(kind: str) -> str | None:
    return claude_code.located(kind).path


def tab_folder(kind: str) -> Path:
    """The working folder of a program that reads its MCP servers from a file in its workspace (Antigravity, Grok): formvis's own,
    inside the data folder, so a tab's token is never written into a folder of the person's pictures."""
    folder = config.data_dir() / "agent-tabs" / kind
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def _mcp_file(folder: Path, kind: str = "antigravity") -> Path:
    if kind == "opencode":
        return folder / "opencode.json"
    return folder / ".mcp.json" if kind == "grok" else folder / ".agents" / "mcp_config.json"


def _entry(kind: str, port: int, token: str) -> dict:
    url = f"http://127.0.0.1:{port}/mcp"
    if kind == "opencode":
        return {"type": "remote", "url": url, "headers": {TAB_HEADER: token}, "enabled": True}
    return {"type": "http", "url": url, "headers": {TAB_HEADER: token}} if kind == "grok" else {"serverUrl": url, "headers": {TAB_HEADER: token}}


def _table(data: dict, kind: str) -> dict:
    """The servers table in the file: OpenCode keeps its MCP servers under "mcp", the others under "mcpServers"."""
    if kind == "opencode":
        data.setdefault("$schema", OPENCODE_SCHEMA)
        return data.setdefault("mcp", {})
    return data.setdefault("mcpServers", {})


def _servers(path: Path) -> dict:
    try:
        data = json.loads(path.read_text(encoding="utf-8") or "{}") if path.exists() else {}
    except ValueError:
        data = None
    table = "mcp" if path.name == "opencode.json" else "mcpServers"
    if not isinstance(data, dict) or not isinstance(data.get(table, {}), dict):
        raise OSError(f"{path} is not an MCP servers file formvis can read, so it was left alone")
    return data


def _replace(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_name(path.name + f".part-{os.getpid()}")
    with os.fdopen(os.open(part, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w", encoding="utf-8") as f:
        f.write(json.dumps(data, indent=2) + "\n")
    os.replace(part, path)


def write_tab_entry(folder: Path, port: int, token: str, kind: str = "antigravity") -> None:
    """The tab's own entry, formvis_tab, in <folder>/.agents/mcp_config.json (ANTIGRAVITY_SPEC) or, for Grok, <folder>/.mcp.json in
    Claude Code's format: the address and the tab's token. Every other entry and key in the file is kept; the file is replaced whole
    and is the user's alone."""
    path = _mcp_file(folder, kind)
    data = _servers(path)
    _table(data, kind)[TAB_ENTRY] = _entry(kind, port, token)
    _replace(path, data)


def remove_tab_entry(folder: Path, token: str, kind: str = "antigravity") -> None:
    """Takes the tab's entry out when the tab closes, only while it still carries this tab's token; nothing else is touched."""
    path = _mcp_file(folder, kind)
    try:
        data = _servers(path)
        table = _table(data, kind)
        entry = table.get(TAB_ENTRY)
        if not isinstance(entry, dict) or (entry.get("headers") or {}).get(TAB_HEADER) != token:
            return
        del table[TAB_ENTRY]
        _replace(path, data)
    except (OSError, ValueError):
        return


def status(fresh: bool = False) -> dict:
    out = {}
    for kind, p in PROGRAMS.items():
        found = claude_code.located(kind, fresh)
        out[kind] = agent_lookup.answer(found, p["install"], claude_code.OTHERWISE) | {"signedIn": None, "install": "" if found.state == "runs" else p["install"], "title": p["title"], "label": p["title"]}
    server = _ollama()
    if not out["ollama"].get("installed") and _answers(server):
        out["ollama"]["server"] = server["baseUrl"]
        out["ollama"]["said"] = f"An Ollama server answers at {server['baseUrl']}; choose Ollama in Preferences, Plugins, Prompts to use its models."
    return out


def _ollama() -> dict:
    """The Ollama provider row from Preferences, or Ollama's usual address when there is none."""
    row = next((r for r in llm._rows() if r.get("preset") == "ollama" or (providers.matching(r.get("baseUrl", "")) or {}).get("id") == "ollama"), None)
    return row or {"preset": "ollama", "baseUrl": providers.preset("ollama")["base_url"], "model": ""}


def _answers(row: dict) -> bool:
    try:
        providers.models(row, None, timeout=1.5)
        return True
    except Exception:
        return False


def _ollama_argv(path: str) -> tuple[list[str], str]:
    model = str(_ollama().get("model") or "")
    if not model:
        try:
            listed = subprocess.run([path, "list"], capture_output=True, text=True, timeout=15, stdin=subprocess.DEVNULL)
            rows = [line.split()[0] for line in (listed.stdout or "").splitlines()[1:] if line.strip()]
            model = rows[0] if rows else ""
        except (OSError, subprocess.SubprocessError):
            model = ""
    if model:
        return [path, "run", model], ""
    return [path, "list"], "Ollama has no model on this computer yet: run ollama pull and a model name in a terminal, then open Ollama again.\r\n"


def open_terminal(kind: str, port: int, cols: int, rows: int, document_folder: str | None = None) -> dict:
    if kind not in TABS:
        raise ValueError(f"No agent program called {kind}")
    found = claude_code.usable(kind)
    if found.state != "runs":
        raise LookupError(claude_code.said(found))
    path = found.path
    if kind == "ollama":
        line, first = _ollama_argv(path)
        session = terminal.open_session(str(Path.home()), cols, rows, PROGRAMS[kind]["title"], agent_lookup.start_argv(line), terminal.base_env(), kind, banner=first)
        return session.describe()
    argv = agent_lookup.start_argv([path])
    token = agents.issue_inapp()
    env = claude_code.terminal_env(token, path, {"FORMVIS_MCP_URL": f"http://127.0.0.1:{port}/mcp"})
    own = tab_folder(kind) if kind in FILE_KINDS else None
    folder = str(own) if own else claude_code.workdir(document_folder) if document_folder else str(config.data_dir())
    try:
        if own:
            write_tab_entry(own, port, token, kind)
        session = terminal.open_session(folder, cols, rows, PROGRAMS[kind]["title"], argv, env, kind)
    except Exception:
        agents.revoke_inapp(token)
        if own:
            remove_tab_entry(own, token, kind)
        raise
    session.on_close.append(lambda: agents.revoke_inapp(token))
    if own:
        session.on_close.append(lambda: remove_tab_entry(own, token, kind))
    return session.describe()


TITLES = {"claude": "Claude Code", **{kind: p["title"] for kind, p in PROGRAMS.items()}}


def _forget_when_done(session: terminal.Session) -> None:
    def wait() -> None:
        while session.alive and session.id in terminal.SESSIONS:
            time.sleep(1.0)
        agent_lookup.forget()
        claude_code._cache["value"] = None
    threading.Thread(target=wait, name=f"install-{session.id}", daemon=True).start()


def install_tab(kind: str, cols: int = 100, rows: int = 30) -> dict:
    """The maker's install line for a program in a shell tab titled "Install <Program>", the line shown first; a second click
    gives the running tab. When it ends the finder forgets what it saw, so the dock finds the program and opens it."""
    if kind not in TITLES:
        raise ValueError(f"No agent program called {kind}")
    argv, line = agent_lookup.install_argv(kind), agent_lookup.install(kind)
    if not argv:
        raise LookupError(f"formvis has no install command for {TITLES[kind]} on this computer")
    title = f"Install {TITLES[kind]}"
    running = next((s for s in terminal.SESSIONS.values() if s.kind == "shell" and s.alive and s.title == title), None)
    if running is not None:
        return running.describe() | {"install": line}
    session = terminal.open_session(str(Path.home()), cols, rows, title, argv, terminal.base_env(), "shell", banner=f"$ {line}\r\n")
    _forget_when_done(session)
    return session.describe() | {"install": line}
