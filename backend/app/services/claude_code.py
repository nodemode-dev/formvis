"""Claude Code in the window (DEV_PLAN 28.5), as Format runs it: the person's own `claude` binary in stream-JSON mode,
with formvis's MCP server attached by the in-app configuration (this engine's port and a per-run token), its messages streamed to the window over a
WebSocket, and each bash call mirrored into the read-only Claude terminal. Sign-in stays Claude Code's own: nothing here
reads or stores a credential."""

import asyncio
import json
import logging
import os
import secrets
import subprocess
import sys
import threading
import time
from pathlib import Path

from app.core import config
from app.services import agent_lookup, agents, terminal

log = logging.getLogger("formvis.claude_code")
KEEP_ENV = agent_lookup.KEEP_ENV
OVERRIDES = {"claude": ("FORMVIS_CLAUDE_BIN",), "codex": ("FORMVIS_CODEX_BIN",), "cursor": ("FORMVIS_CURSOR_BIN",), "antigravity": ("FORMVIS_ANTIGRAVITY_BIN",), "grok": ("FORMVIS_GROK_BIN",),
             "opencode": ("FORMVIS_OPENCODE_BIN",), "ollama": ("FORMVIS_OLLAMA_BIN",)}
# Contract C3: OpenCode and Ollama join the family's finder, and Grok is shown as Grok Build, from here at run time, so the
# shared finder (agent_lookup.py) stays as the family ships it.
agent_lookup.register("grok", "Grok Build", **{k: v for k, v in agent_lookup.PROGRAMS["grok"].items() if k != "title"})
agent_lookup.register("opencode", "OpenCode", ("opencode",), setting="opencodeBin", install="curl -fsSL https://opencode.ai/install | bash",
                      install_windows="npm install -g opencode-ai", home=(".opencode/bin",), windows=("home:.opencode/bin", "roaming:npm"))
agent_lookup.register("ollama", "Ollama", ("ollama",), setting="ollamaBin", install="curl -fsSL https://ollama.com/install.sh | sh",
                      install_windows="irm https://ollama.com/install.ps1 | iex", windows=("local:Programs/Ollama",),
                      mac_files=("Ollama.app/Contents/Resources/ollama",))
SHELL_WAIT = 10.0
CHECK_WAIT = 15.0
OTHERWISE = ""
MODES = {"ask": "manual", "auto-edits": "acceptEdits", "plan": "plan"}
INSTALL = "irm https://claude.ai/install.ps1 | iex" if sys.platform == "win32" else "curl -fsSL https://claude.ai/install.sh | bash"
MISSING = f"Claude Code is not installed. Install it with: {INSTALL}"
NOTE = ("You are answering in formvis, a layered image editor, inside a panel next to the canvas. Your working directory is the "
        "formvis repository. To edit the open picture use the formvis MCP server's tools; to change formvis's own code, edit the files.")
PERMISSION_WAIT = 600
LOG_KEEP = 3000
_cache: dict = {"at": 0.0, "value": None}
BESIDE = ".formvis-tab"
PASTE = ("\x1b[200~", "\x1b[201~")
CHAT_FILES = "chat"
FILES: dict[str, list[Path]] = {}


def _private_file(path: Path, text: str) -> Path:
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(text)
    return path


def private_file(owner: str, stem: str, text: str, suffix: str) -> str:
    """A file only this user can read (0600, in the data folder's AgentTokens, 0700), removed by forget_files(owner)."""
    folder = config.data_dir() / "AgentTokens"
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    path = _private_file(folder / f"{stem}-{secrets.token_hex(8)}{suffix}", text)
    FILES.setdefault(owner, []).append(path)
    return str(path)


def forget_files(owner: str) -> None:
    for gone in FILES.pop(owner, []):
        try:
            gone.unlink()
            if gone.parent.name == BESIDE:
                gone.parent.rmdir()
        except OSError:
            pass


def spaced(word: str) -> bool:
    return any(c in word for c in " \t")


def plain(path: str) -> str:
    return agent_lookup.short_name(path) if spaced(path) else path


def beside(folder: Path, owner: str, *paths: str) -> list[str]:
    """Private copies of files in <folder>/.formvis-tab, named relative to the folder a program starts in, for a data folder
    whose path keeps a space even by its short name."""
    home = folder / BESIDE
    home.mkdir(mode=0o700, exist_ok=True)
    out = []
    for path in paths:
        copy = _private_file(home / f"{secrets.token_hex(8)}{Path(path).suffix}", Path(path).read_text(encoding="utf-8"))
        FILES.setdefault(owner, []).append(copy)
        out.append(os.path.join(BESIDE, copy.name))
    return out


def windows_files(owner: str, folder: Path, note: str, mcp: str | None = None) -> tuple[str | None, str]:
    """On Windows, when cmd.exe would refuse the words: the system note and the MCP settings in private files, by short names,
    or copied beside the working folder when those still have a space."""
    note_file = plain(private_file(owner, "note", note, ".txt"))
    mcp_file = plain(private_file(owner, "mcp", mcp, ".json")) if mcp else None
    if spaced(note_file) or (mcp_file and spaced(mcp_file)):
        try:
            copies = beside(folder, owner, *[p for p in (mcp_file, note_file) if p])
        except OSError:
            return mcp_file, note_file
        mcp_file, note_file = (copies[0], copies[1]) if mcp_file else (None, copies[0])
    return mcp_file, note_file


def type_when_ready(session: terminal.Session, text: str, limit: float = 45.0) -> None:
    """Types a first message into a tab once its screen has been still for a moment, as one bracketed paste."""
    def wait() -> None:
        started, seen, still = time.time(), "", 0.0
        while session.alive and time.time() - started < limit:
            time.sleep(0.3)
            now = session.scrollback()[-2000:]
            still = still + 0.3 if now and now == seen else 0.0
            seen = now
            if still >= 1.5:
                terminal.write(session.id, PASTE[0] + text + PASTE[1] + "\r")
                return
    threading.Thread(target=wait, name=f"first-message-{session.id}", daemon=True).start()


def child_env(path: str | None = None) -> dict:
    return agent_lookup.child_env(path, front=[config.REPO_DIR], extra={"CLAUDE_PROJECT_DIR": str(config.REPO_DIR)}, shell_timeout=SHELL_WAIT)


def setting(kind: str) -> str | None:
    return None


def located(kind: str, fresh: bool = False) -> agent_lookup.Found:
    """One of the agent programs, found by the family's finder and asked for its version in the child environment."""
    found = agent_lookup.find(kind, setting=setting(kind), override_vars=OVERRIDES.get(kind, ()), shell_timeout=SHELL_WAIT, fresh=fresh)
    return agent_lookup.check(found, child_env(found.path), CHECK_WAIT, fresh)


def usable(kind: str) -> agent_lookup.Found:
    found = located(kind)
    return found if found.state == "runs" else located(kind, fresh=True)


def said(found: agent_lookup.Found) -> str:
    return agent_lookup.sentence(found, agent_lookup.install(found.program), OTHERWISE)


def cli() -> str | None:
    return located("claude").path


def _signed_in(path: str) -> bool | None:
    if os.environ.get("ANTHROPIC_API_KEY") or os.environ.get("CLAUDE_CODE_OAUTH_TOKEN"):
        return True
    try:
        out = agent_lookup.run([path, "auth", "status"], child_env(path), CHECK_WAIT)
    except (OSError, subprocess.SubprocessError):
        return None
    try:
        data = json.loads(out.stdout)
    except ValueError:
        return None
    return bool(data.get("loggedIn")) if isinstance(data, dict) and "loggedIn" in data else None


def info(fresh: bool = False) -> dict:
    if not fresh and _cache["value"] is not None and time.time() - _cache["at"] < 60:
        return _cache["value"]
    found = located("claude", fresh)
    signed = _signed_in(found.path) if found.state == "runs" else None
    _cache["value"], _cache["at"] = agent_lookup.answer(found, INSTALL, OTHERWISE) | {"signedIn": signed, "install": INSTALL}, time.time()
    return _cache["value"]


class Agent:
    def __init__(self) -> None:
        self.proc: subprocess.Popen | None = None
        self.gen = 0
        self.mode = "ask"
        self.session: str | None = None
        self.state = "idle"
        self.log: list[dict] = []
        self.subscribers: set[asyncio.Queue] = set()
        self.lock = threading.Lock()
        self.waiting: dict[str, dict] = {}
        self.names: dict[str, str] = {}
        self.streamed: set[str] = set()
        self.message_id = ""
        self.stderr_tail: list[str] = []

    def describe(self) -> dict:
        return {"running": self.proc is not None and self.proc.poll() is None, "state": self.state, "mode": self.mode, "session": self.session}


AGENT = Agent()


def _deliver(msg: dict) -> None:
    for q in list(AGENT.subscribers):
        if q.qsize() < 4000:
            q.put_nowait(msg)


def publish(msg: dict, keep: bool = True) -> None:
    if keep:
        with AGENT.lock:
            AGENT.log.append(msg)
            del AGENT.log[:-LOG_KEEP]
    terminal.call_in_loop(_deliver, msg)


def set_state(state: str) -> None:
    AGENT.state = state
    publish({"type": "state", **AGENT.describe()}, keep=False)


def backlog() -> list[dict]:
    with AGENT.lock:
        return list(AGENT.log)


def _write(obj: dict) -> bool:
    proc = AGENT.proc
    if proc is None or proc.poll() is not None or proc.stdin is None or proc.stdin.closed:
        return False
    try:
        proc.stdin.write(json.dumps(obj) + "\n")
        proc.stdin.flush()
        return True
    except (BrokenPipeError, ValueError, OSError):
        return False


def _respond(request_id: str, body: dict) -> None:
    _write({"type": "control_response", "response": {"subtype": "success", "request_id": request_id, "response": body}})


def summary(name: str, inp: dict) -> str:
    if name == "Bash":
        return str(inp.get("command") or "")[:400]
    path = inp.get("file_path") or inp.get("notebook_path") or inp.get("path")
    if path:
        return str(path)[:400]
    if not inp:
        return ""
    return json.dumps(inp, ensure_ascii=False)[:240]


def _decide(request_id: str, req: dict, gen: int) -> None:
    name, inp = str(req.get("tool_name") or ""), req.get("input") or {}
    if AGENT.mode == "plan" or name == "ExitPlanMode":
        return _respond(request_id, {"behavior": "deny", "message": "Plan mode is on in formvis: describe the plan and the person will switch modes to carry it out."})
    if name == "AskUserQuestion":
        return _respond(request_id, {"behavior": "deny", "message": "Questions cannot be shown here: ask in your reply instead."})
    gate = {"event": threading.Event(), "allow": False}
    AGENT.waiting[request_id] = gate
    publish({"type": "permission", "id": request_id, "tool": name, "summary": summary(name, inp)})
    gate["event"].wait(PERMISSION_WAIT)
    AGENT.waiting.pop(request_id, None)
    publish({"type": "permission_done", "id": request_id, "allowed": bool(gate["allow"])})
    if AGENT.gen != gen:
        return
    if gate["allow"]:
        _respond(request_id, {"behavior": "allow", "updatedInput": inp})
    else:
        _respond(request_id, {"behavior": "deny", "message": f"The person declined this {name} call. Do not retry it the same way; say what you would have done instead."})


def answer(request_id: str, allow: bool) -> bool:
    gate = AGENT.waiting.get(request_id)
    if gate is None:
        return False
    gate["allow"] = allow
    gate["event"].set()
    return True


def _text_of(c) -> str:
    if isinstance(c, str):
        return c
    if isinstance(c, list):
        return "\n".join(str(x.get("text") or "") for x in c if isinstance(x, dict) and x.get("type") == "text")
    return ""


def _on_stream(e: dict) -> None:
    t = e.get("type")
    if t == "message_start":
        AGENT.message_id = str((e.get("message") or {}).get("id") or time.time())
    elif t == "content_block_start":
        block = e.get("content_block") or {}
        kind = block.get("type")
        if kind in ("text", "thinking"):
            AGENT.streamed.add(AGENT.message_id)
            publish({"type": "block", "id": f"{AGENT.message_id}:{e.get('index', 0)}", "kind": kind})
    elif t == "content_block_delta":
        d = e.get("delta") or {}
        piece = d.get("text") if d.get("type") == "text_delta" else d.get("thinking") if d.get("type") == "thinking_delta" else None
        if piece:
            publish({"type": "delta", "id": f"{AGENT.message_id}:{e.get('index', 0)}", "text": piece})


def _on_assistant(message: dict) -> None:
    mid = str(message.get("id") or "")
    for i, b in enumerate(message.get("content") or []):
        if not isinstance(b, dict):
            continue
        if b.get("type") == "tool_use":
            name, inp, tid = str(b.get("name") or ""), b.get("input") or {}, str(b.get("id") or "")
            AGENT.names[tid] = name
            publish({"type": "tool", "id": tid, "name": name, "summary": summary(name, inp)})
            if name == "Bash":
                terminal.agent_write(f"\x1b[1;36m$\x1b[0m {inp.get('command') or ''}\n")
        elif b.get("type") in ("text", "thinking") and mid not in AGENT.streamed:
            key = "text" if b["type"] == "text" else "thinking"
            publish({"type": "block", "id": f"{mid}:{i}", "kind": b["type"]})
            publish({"type": "delta", "id": f"{mid}:{i}", "text": str(b.get(key) or "")})


def _on_results(message: dict) -> None:
    content = message.get("content")
    if not isinstance(content, list):
        return
    for b in content:
        if not isinstance(b, dict) or b.get("type") != "tool_result":
            continue
        tid, text, bad = str(b.get("tool_use_id") or ""), _text_of(b.get("content"))[:20_000], bool(b.get("is_error"))
        publish({"type": "tool_result", "id": tid, "text": text[:2000], "error": bad})
        if AGENT.names.get(tid) == "Bash" and text.strip():
            color = "\x1b[31m" if bad else "\x1b[2m"
            terminal.agent_write(f"{color}{text.rstrip()}\x1b[0m\n")


def _read(proc: subprocess.Popen, gen: int) -> None:
    for line in proc.stdout:
        if AGENT.gen != gen:
            return
        try:
            ev = json.loads(line)
        except ValueError:
            continue
        t, parent = ev.get("type"), ev.get("parent_tool_use_id")
        if t == "stream_event" and not parent:
            _on_stream(ev.get("event") or {})
        elif t == "assistant":
            _on_assistant(ev.get("message") or {})
        elif t == "user" and not parent:
            _on_results(ev.get("message") or {})
        elif t == "system" and ev.get("subtype") == "init":
            AGENT.session = ev.get("session_id") or AGENT.session
            set_state("busy" if AGENT.state == "busy" else "ready")
        elif t == "control_request":
            req = ev.get("request") or {}
            if req.get("subtype") == "can_use_tool":
                threading.Thread(target=_decide, args=(ev.get("request_id"), req, gen), daemon=True).start()
            else:
                _respond(ev.get("request_id"), {})
        elif t == "result":
            AGENT.session = ev.get("session_id") or AGENT.session
            bad = bool(ev.get("is_error")) or ev.get("subtype") not in (None, "success")
            text = str(ev.get("result") or "")
            if bad and ("login" in text.lower() or "api key" in text.lower()):
                text += " Open a terminal, run claude and sign in with /login, then send again."
            publish({"type": "result", "ok": not bad, "text": text if bad else "", "costUsd": ev.get("total_cost_usd")})
            set_state("ready")
    if AGENT.gen != gen:
        return
    tail = " ".join(AGENT.stderr_tail[-3:]).strip()
    AGENT.proc = None
    publish({"type": "notice", "text": f"Claude Code stopped{': ' + tail if tail else '.'}"})
    set_state("exited")


def _drain(proc: subprocess.Popen, gen: int) -> None:
    for line in proc.stderr:
        if AGENT.gen != gen:
            return
        AGENT.stderr_tail.append(line.rstrip())
        del AGENT.stderr_tail[:-20]


def mcp_config() -> str | None:
    path = config.REPO_DIR / ".mcp.json"
    return str(path) if path.is_file() else None


def chat_argv(path: str, mode: str, port: int | None, session: str | None, mcp: str | None = None, note: str | None = None) -> list[str]:
    args = [path, "-p", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose", "--include-partial-messages",
            "--permission-prompt-tool", "stdio", "--permission-mode", MODES[mode]] + (["--append-system-prompt-file", note] if note else ["--append-system-prompt", NOTE])
    conf = mcp_config()
    if port:
        args += ["--mcp-config", mcp or inapp_mcp_config(port), "--strict-mcp-config"]
    elif conf:
        args += ["--mcp-config", conf]
    if session:
        args += ["--resume", session]
    return agent_lookup.start_argv(args)


def chat_launch(path: str, mode: str, port: int | None, session: str | None) -> list[str]:
    try:
        return chat_argv(path, mode, port, session)
    except agent_lookup.CommandLineRefused:
        if not agent_lookup.windows():
            raise
    mcp, note = windows_files(CHAT_FILES, config.REPO_DIR, NOTE, inapp_mcp_config(port) if port else None)
    return chat_argv(plain(path), mode, port, session, mcp, note)


def start(mode: str = "ask", fresh: bool = False, port: int | None = None) -> dict:
    if mode not in MODES:
        raise ValueError("The mode is ask, auto-edits or plan.")
    found = info()
    if not found["installed"]:
        raise LookupError(found["said"])
    running = AGENT.proc is not None and AGENT.proc.poll() is None
    if running and AGENT.mode == mode and not fresh:
        return AGENT.describe()
    if running or AGENT.proc is not None:
        stop(quiet=True)
    if fresh:
        AGENT.session = None
        with AGENT.lock:
            AGENT.log.clear()
    AGENT.mode = mode
    AGENT.gen += 1
    gen = AGENT.gen
    AGENT.stderr_tail.clear()
    AGENT.streamed.clear()
    AGENT.names.clear()
    set_state("starting")
    try:
        AGENT.token = agents.issue_inapp() if port else ""
        proc = subprocess.Popen(chat_launch(found["path"], mode, port, AGENT.session), cwd=str(config.REPO_DIR), env=child_env(found["path"]) | ({INAPP_VAR: AGENT.token} if port else {}), stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, bufsize=1)
    except OSError as exc:
        forget_files(CHAT_FILES)
        set_state("exited")
        raise RuntimeError(f"Claude Code could not start: {exc}")
    AGENT.proc = proc
    threading.Thread(target=_read, args=(proc, gen), name="claude-read", daemon=True).start()
    threading.Thread(target=_drain, args=(proc, gen), name="claude-err", daemon=True).start()
    _write({"type": "control_request", "request_id": "formvis-init", "request": {"subtype": "initialize", "hooks": None}})
    set_state("ready")
    return AGENT.describe()


def send(text: str) -> None:
    if AGENT.proc is None or AGENT.proc.poll() is not None:
        raise LookupError("Claude Code is not running: start it first.")
    publish({"type": "user", "text": text})
    if not _write({"type": "user", "message": {"role": "user", "content": [{"type": "text", "text": text}]}, "parent_tool_use_id": None, "session_id": ""}):
        raise RuntimeError("Claude Code did not take the message.")
    set_state("busy")


def stop(quiet: bool = False) -> dict:
    proc = AGENT.proc
    AGENT.gen += 1
    AGENT.proc = None
    agents.revoke_inapp(getattr(AGENT, "token", ""))
    AGENT.token = ""
    forget_files(CHAT_FILES)
    for gate in list(AGENT.waiting.values()):
        gate["allow"] = False
        gate["event"].set()
    if proc is not None:
        try:
            proc.terminate()
            proc.wait(timeout=3)
        except subprocess.TimeoutExpired:
            proc.kill()
        except OSError:
            pass
    if not quiet:
        publish({"type": "notice", "text": "Stopped."})
    set_state("stopped")
    return AGENT.describe()


TERMINAL_NOTE = ("You are Claude Code running in the terminal dock inside formvis, the layered image editor open on this computer. "
                 "Edit pictures with the formvis MCP server's tools: start with get_document for the layers and their ids, and look with get_image before and after a change. "
                 "They act on the document open in the window, the person sees every change happen, and each change is one undo step. "
                 "Use the formvis-driving skill when it is available.")
INAPP_VAR = "FORMVIS_INAPP_TOKEN"
_open_lock = threading.Lock()


def program() -> str | None:
    found = located("claude")
    return found.path if found.state == "runs" else None


def inapp_mcp_config(port: int) -> str:
    return json.dumps({"mcpServers": {"formvis": {"type": "http", "url": f"http://127.0.0.1:{port}/mcp", "headers": {"x-formvis-inapp": "${" + INAPP_VAR + "}"}}}})


def terminal_env(token: str, path: str | None = None, extra: dict | None = None) -> dict:
    return agent_lookup.child_env(path, base=terminal.base_env(), front=[config.REPO_DIR], extra={INAPP_VAR: token} | (extra or {}), shell_timeout=SHELL_WAIT)


def terminal_argv(path: str, port: int, prompt: str | None, resume: str | None, mcp: str | None = None, note: str | None = None) -> list[str]:
    cmd = [path, "--mcp-config", mcp or inapp_mcp_config(port), "--allowedTools", "mcp__formvis"] + (["--append-system-prompt-file", note] if note else ["--append-system-prompt", TERMINAL_NOTE])
    if resume:
        cmd += ["--strict-mcp-config", "--resume", resume]
    if prompt:
        cmd += ["--", prompt]
    return agent_lookup.start_argv(cmd)


def terminal_launch(path: str, port: int, prompt: str | None, resume: str | None, token: str, folder: str) -> tuple[list[str], str | None]:
    """The tab's words, and a first prompt to type into it later when cmd.exe would refuse it as a word (Windows only)."""
    try:
        return terminal_argv(path, port, prompt, resume), None
    except agent_lookup.CommandLineRefused:
        if not agent_lookup.windows():
            raise
    mcp, note = windows_files(token, Path(folder), TERMINAL_NOTE, inapp_mcp_config(port))
    path = plain(path)
    try:
        return terminal_argv(path, port, prompt, resume, mcp, note), None
    except agent_lookup.CommandLineRefused:
        if not prompt:
            raise
    return terminal_argv(path, port, None, resume, mcp, note), prompt


def workdir(document_folder: str | None = None) -> str:
    return document_folder if document_folder and os.path.isdir(document_folder) else str(config.data_dir())


def open_terminal(port: int, prompt: str | None = None, resume: str | None = None, cols: int = 100, rows: int = 30,
                  fresh: bool = False, document_folder: str | None = None) -> dict:
    """The person's own Claude Code in a terminal tab, connected to this formvis without the outside-agent question. A live tab is
    reused (a prompt is typed into it) unless fresh or resume asks for another; LookupError when the program is not installed."""
    with _open_lock:
        running = terminal.live_claude()
        if running is not None and not fresh and not resume:
            if prompt:
                terminal.write(running.id, prompt.replace("\r\n", "\n").replace("\r", "\n") + "\r")
            return running.describe()
        found = usable("claude")
        if found.state != "runs":
            raise LookupError(said(found))
        path = found.path
        title = "Claude Code (from Chat)" if resume else "Claude Code"
        folder = str(config.REPO_DIR) if resume else workdir(document_folder)   # a conversation is kept per folder, and the Chat tab's runs in the repository
        token = agents.issue_inapp()
        try:
            argv, later = terminal_launch(path, port, prompt, resume, token, folder)
            session = terminal.open_session(folder, cols, rows, title, argv, terminal_env(token, path), "claude")
        except Exception:
            agents.revoke_inapp(token)
            forget_files(token)
            raise
        session.on_close.append(lambda: agents.revoke_inapp(token))
        session.on_close.append(lambda: forget_files(token))
        if later:
            type_when_ready(session, later)
        return session.describe()
