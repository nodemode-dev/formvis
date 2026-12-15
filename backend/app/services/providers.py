"""The language model providers (contract C2): the ready-made presets beside your own OpenAI-compatible services, and the
three request shapes they speak. Everything formvis sends is a chat completions request; `complete` sends it in the
shape the provider and model take (chat completions, OpenAI's Responses for OpenCode's gpt- models, Anthropic's
Messages for Anthropic and OpenCode's Anthropic-compatible models) and gives the answer back as chat completions. The key
goes only to the provider's own address."""
import json
import urllib.error
import urllib.request

from app.services import outbound

PRESETS = (
    {"id": "opencode-zen", "name": "OpenCode", "base_url": "https://opencode.ai/inference/openai/v1", "api": "zen",
     "messages_url": "https://opencode.ai/inference/anthropic/v1/messages", "models_url": "https://opencode.ai/inference/v1/models",
     "older": ("https://opencode.ai/zen/v1",)},
    {"id": "opencode-go", "name": "OpenCode Go", "base_url": "https://opencode.ai/zen/go/v1", "api": "chat"},
    {"id": "anthropic", "name": "Anthropic", "base_url": "https://api.anthropic.com/v1", "api": "messages"},
    {"id": "openai", "name": "OpenAI", "base_url": "https://api.openai.com/v1", "api": "chat"},
    {"id": "xai", "name": "xAI", "base_url": "https://api.x.ai/v1", "api": "chat"},
    {"id": "google", "name": "Google", "base_url": "https://generativelanguage.googleapis.com/v1beta/openai", "api": "chat"},
    {"id": "openrouter", "name": "OpenRouter", "base_url": "https://openrouter.ai/api/v1", "api": "chat"},
    {"id": "ollama", "name": "Ollama", "base_url": "http://127.0.0.1:11434/v1", "api": "chat"},
    {"id": "lmstudio", "name": "LM Studio", "base_url": "http://127.0.0.1:1234/v1", "api": "chat"},
)
ANTHROPIC_VERSION = "2023-06-01"


class ProviderError(Exception):
    def __init__(self, message: str, status: int = 502, code: int = 0):
        super().__init__(message)
        self.status = status
        self.code = code


def preset(preset_id: str | None) -> dict | None:
    return next((p for p in PRESETS if p["id"] == preset_id), None)


def matching(base_url: str) -> dict | None:
    """The preset whose address this is, for a row kept before the presets."""
    url = (base_url or "").rstrip("/")
    return next((p for p in PRESETS if p["base_url"] == url or url in p.get("older", ())), None)


def _url(entry: dict, kind: str) -> str:
    """Where `kind` (messages, models, responses or chat) goes: the preset's own address for it when the row uses the
    preset's current address (OpenCode keeps Messages and its model list apart), else beside the row's address. A row
    kept at OpenCode's older /zen/v1 address still works there."""
    p = preset(entry.get("preset"))
    base = entry["baseUrl"].rstrip("/")
    if p and base == p["base_url"] and p.get(f"{kind}_url"):
        return p[f"{kind}_url"]
    return base + {"messages": "/messages", "models": "/models", "responses": "/responses", "chat": "/chat/completions"}[kind]


#: Model ids a provider's model list marked as Anthropic-compatible, by address (OpenCode's list says so per model).
_anthropic_models: dict[str, set[str]] = {}


def endpoint(entry: dict) -> str:
    """chat, responses or messages: Anthropic takes Messages; OpenCode takes Responses for gpt- models, Messages
    for those its model list marks Anthropic-compatible and chat completions for the rest; every other provider takes chat completions."""
    p = preset(entry.get("preset"))
    api = p["api"] if p else "chat"
    model = str(entry.get("model") or "")
    if api == "messages":
        return "messages"
    if api == "zen":
        if model.startswith("gpt-"):
            return "responses"
        if model in _anthropic_models.get(entry.get("baseUrl", ""), set()) or model.startswith("claude-"):
            return "messages"
    return "chat"


def _headers(entry: dict, key: str | None, kind: str) -> dict:
    h = {"Content-Type": "application/json"}
    if key and kind == "messages":
        h["x-api-key"] = key
        h["anthropic-version"] = ANTHROPIC_VERSION
        if preset(entry.get("preset")) and preset(entry.get("preset"))["api"] == "zen":
            h["Authorization"] = f"Bearer {key}"
    elif key:
        h["Authorization"] = f"Bearer {key}"
    return h


def _send(url: str, headers: dict, body: dict | None, timeout: float) -> dict:
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None, headers=headers, method="POST" if body is not None else "GET")
    try:
        with outbound.opener.open(req, timeout=timeout) as r:
            return json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as exc:
        raise ProviderError(f"The model's service answered with an error ({exc.code}).", 502, exc.code) from exc


def models(entry: dict, key: str | None, timeout: float = 10) -> list[str]:
    """The model ids the provider lists (GET /models); OpenCode's Anthropic-compatible ones are remembered for `endpoint`."""
    kind = "messages" if endpoint({**entry, "model": ""}) == "messages" else "chat"
    data = _send(_url(entry, "models"), _headers(entry, key, kind), None, timeout).get("data", [])
    ids, anth = [], set()
    for m in data if isinstance(data, list) else []:
        if not isinstance(m, dict) or not m.get("id"):
            continue
        ids.append(str(m["id"]))
        said = json.dumps({k: v for k, v in m.items() if k != "id"}).lower()
        if "anthropic" in said or "/messages" in said:
            anth.add(str(m["id"]))
    _anthropic_models[entry["baseUrl"]] = anth
    return ids[:200]


def _text(content) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(str(p.get("text") or "") for p in content if isinstance(p, dict) and p.get("type") == "text")
    return ""


def _to_messages(body: dict) -> dict:
    """A chat completions body as Anthropic's Messages: system apart, tool calls as tool_use, tool results as tool_result,
    pictures as base64 image blocks."""
    system, out = [], []
    for m in body.get("messages") or []:
        role = m.get("role")
        if role == "system":
            system.append(_text(m.get("content")))
            continue
        if role == "tool":
            block = {"type": "tool_result", "tool_use_id": str(m.get("tool_call_id") or ""), "content": _text(m.get("content"))}
            if out and out[-1]["role"] == "user" and isinstance(out[-1]["content"], list):
                out[-1]["content"].append(block)
            else:
                out.append({"role": "user", "content": [block]})
            continue
        parts = []
        content = m.get("content")
        for p in content if isinstance(content, list) else ([{"type": "text", "text": content}] if content else []):
            if not isinstance(p, dict):
                continue
            if p.get("type") == "text" and p.get("text"):
                parts.append({"type": "text", "text": str(p["text"])})
            elif p.get("type") == "image_url":
                url = str((p.get("image_url") or {}).get("url") or "")
                if url.startswith("data:") and ";base64," in url:
                    media, data = url[5:].split(";base64,", 1)
                    parts.append({"type": "image", "source": {"type": "base64", "media_type": media, "data": data}})
        for c in m.get("tool_calls") or []:
            fn = c.get("function") or {}
            try:
                args = json.loads(fn.get("arguments") or "{}")
            except ValueError:
                args = {}
            parts.append({"type": "tool_use", "id": str(c.get("id") or ""), "name": str(fn.get("name") or ""), "input": args})
        out.append({"role": "assistant" if role == "assistant" else "user", "content": parts or [{"type": "text", "text": " "}]})
    tools = [{"name": t["function"]["name"], "description": t["function"].get("description", ""), "input_schema": t["function"].get("parameters") or {"type": "object"}}
             for t in body.get("tools") or [] if isinstance(t, dict) and isinstance(t.get("function"), dict)]
    return {"model": body.get("model"), "max_tokens": int(body.get("max_tokens") or 1200), "messages": out,
            **({"system": "\n\n".join(system)} if system else {}), **({"temperature": body["temperature"]} if "temperature" in body else {}), **({"tools": tools} if tools else {})}


def _from_messages(reply: dict) -> dict:
    text, calls = [], []
    for b in reply.get("content") or []:
        if b.get("type") == "text":
            text.append(str(b.get("text") or ""))
        elif b.get("type") == "tool_use":
            calls.append({"id": str(b.get("id") or ""), "type": "function", "function": {"name": str(b.get("name") or ""), "arguments": json.dumps(b.get("input") or {})}})
    u = reply.get("usage") or {}
    i, o = int(u.get("input_tokens") or 0), int(u.get("output_tokens") or 0)
    return {"choices": [{"message": {"content": "".join(text), "tool_calls": calls}}], "usage": {"prompt_tokens": i, "completion_tokens": o, "total_tokens": i + o}}


def _to_responses(body: dict) -> dict:
    """A chat completions body as OpenAI's Responses input: messages as input items, tool calls and their results as
    function_call and function_call_output items."""
    items, system = [], []
    for m in body.get("messages") or []:
        role = m.get("role")
        if role == "system":
            system.append(_text(m.get("content")))
        elif role == "tool":
            items.append({"type": "function_call_output", "call_id": str(m.get("tool_call_id") or ""), "output": _text(m.get("content"))})
        else:
            content = m.get("content")
            parts = []
            for p in content if isinstance(content, list) else ([{"type": "text", "text": content}] if content else []):
                if isinstance(p, dict) and p.get("type") == "text":
                    parts.append({"type": "output_text" if role == "assistant" else "input_text", "text": str(p.get("text") or "")})
                elif isinstance(p, dict) and p.get("type") == "image_url" and role != "assistant":
                    parts.append({"type": "input_image", "image_url": str((p.get("image_url") or {}).get("url") or "")})
            if parts:
                items.append({"role": "assistant" if role == "assistant" else "user", "content": parts})
            for c in m.get("tool_calls") or []:
                fn = c.get("function") or {}
                items.append({"type": "function_call", "call_id": str(c.get("id") or ""), "name": str(fn.get("name") or ""), "arguments": str(fn.get("arguments") or "{}")})
    tools = [{"type": "function", "name": t["function"]["name"], "description": t["function"].get("description", ""), "parameters": t["function"].get("parameters") or {"type": "object"}}
             for t in body.get("tools") or [] if isinstance(t, dict) and isinstance(t.get("function"), dict)]
    return {"model": body.get("model"), "input": items, "max_output_tokens": int(body.get("max_tokens") or 1200),
            **({"instructions": "\n\n".join(system)} if system else {}), **({"tools": tools} if tools else {})}


def _from_responses(reply: dict) -> dict:
    text, calls = [], []
    for item in reply.get("output") or []:
        if item.get("type") == "message":
            text += [str(c.get("text") or "") for c in item.get("content") or [] if c.get("type") == "output_text"]
        elif item.get("type") == "function_call":
            calls.append({"id": str(item.get("call_id") or item.get("id") or ""), "type": "function", "function": {"name": str(item.get("name") or ""), "arguments": str(item.get("arguments") or "{}")}})
    u = reply.get("usage") or {}
    i, o = int(u.get("input_tokens") or 0), int(u.get("output_tokens") or 0)
    return {"choices": [{"message": {"content": "".join(text), "tool_calls": calls}}], "usage": {"prompt_tokens": i, "completion_tokens": o, "total_tokens": i + o}}


def complete(entry: dict, key: str | None, body: dict, timeout: float = 120) -> dict:
    """`body` (chat completions) sent the way `entry` takes it; the answer as chat completions."""
    kind = endpoint(entry)
    if kind == "messages":
        return _from_messages(_send(_url(entry, "messages"), _headers(entry, key, kind), _to_messages(body), timeout))
    if kind == "responses":
        return _from_responses(_send(_url(entry, "responses"), _headers(entry, key, kind), _to_responses(body), timeout))
    return _send(_url(entry, "chat"), _headers(entry, key, kind), body, timeout)
