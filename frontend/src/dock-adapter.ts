import type { ConsentChoice, ConsentRequest, DockAdapter, DockAgentStatus, DockAppTab, DockChannel, DockChatEvent, DockProgramStatus, DockTerminal, StoredChoice, StoredChoiceState } from './dock/adapter';
import { jsonLegacy } from './dock/state';
import { api, ApiError, socketTo } from './io/api';
import { onAndroid, termuxAllow, termuxCheck, termuxRun, type TermuxState } from './io/android';
import { DOCK_KEY, setDockTourSeen } from './dock-tour';
import { anyDialogOpen } from './ui/dialogs';
import { el, isMac, patchList, q, setHidden, setText } from './ui/dom';
import { t } from './ui/i18n';
import { icon } from './ui/icons';
import { loadPrefs, savePrefs } from './ui/prefs';

/** Contract C3: the dock's programs beyond the shared module's own, registered here so the hash-locked module stays as shipped.
 *  The module names an unknown kind by the status's label, so OpenCode and Ollama carry theirs, and Grok's string reads Grok Build. */
type Extra = 'antigravity' | 'grok' | 'opencode' | 'ollama';
const EXTRA: readonly Extra[] = ['antigravity', 'grok', 'opencode', 'ollama'];
const NAMES = new Map([['opencode', 'OpenCode'], ['ollama', 'Ollama']]);
const PROGRAM_LIST = 'Codex, OpenCode, Grok Build, Cursor, Antigravity and Ollama';

/** Android (contract C3): the agents run in Termux through the shell's shared bridge, so the dock lists those Termux has on
 *  its PATH (Claude Code, Codex, OpenCode, Grok Build), each with a Start button, or the two setup steps. Built once; a
 *  check changes only the sentence and the two keyed lists. */
function termuxTab(): DockAppTab {
  return {
    id: 'termux', label: t('Termux Agents'), icon: icon('terminal', 13),
    mount(host) {
      const pane = el('<div class="cv-panel-section"><span class="cv-note" aria-live="polite"></span><ol class="cv-note"></ol><div></div><div><button type="button" class="cv-btn" data-t="allow"></button> <button type="button" class="cv-btn" data-t="check"></button></div></div>');
      const say = q(pane, 'span'), steps = q<HTMLOListElement>(pane, 'ol'), agents = q(pane, 'div');
      const allow = q<HTMLButtonElement>(pane, '[data-t="allow"]'), again = q<HTMLButtonElement>(pane, '[data-t="check"]');
      setText(allow, t('Allow')); setText(again, t('Check Again'));
      const show = (st: TermuxState): void => {
        setHidden(allow, !st.installed || st.permitted);
        setHidden(steps, !st.steps.length);
        patchList(steps, st.steps, { key: (s) => s, create: (s) => { const li = document.createElement('li'); li.textContent = t(s); return li; }, update: () => undefined });
        patchList(agents, st.agents, {
          key: (a) => a.id,
          create: (a) => { const b = el<HTMLButtonElement>('<button type="button" class="cv-btn"></button>'); b.dataset.agent = a.id; setText(b, t(`Start ${a.label}`)); return b; },
          update: (node, a) => setText(node, t(`Start ${a.label}`)),
        });
        if (!st.installed) setText(say, t('Claude Code, Codex, OpenCode and Grok Build run on this device inside Termux. Install Termux from F-Droid or GitHub, then check again.'));
        else if (!st.answered || !st.permitted) setText(say, st.note || t('Two steps let formvis start agents in Termux:'));
        else if (!st.agents.length) setText(say, t('Termux has none of Claude Code, Codex, OpenCode or Grok Build yet. Install one in Termux, then check again.'));
        else setText(say, t('Each agent starts in a new Termux session and asks you to sign in the first time.'));
      };
      const check = (): void => { setText(say, t('Asking Termux which agents it has.')); void termuxCheck().then(show); };
      agents.addEventListener('click', (e) => {
        const b = e.target instanceof Element ? e.target.closest<HTMLButtonElement>('[data-agent]') : null;
        if (b?.dataset.agent) void termuxRun(b.dataset.agent).then((ok) => { if (!ok) setText(say, t('Termux did not start that agent. Check the two steps, then try again.')); });
      });
      allow.addEventListener('click', () => void termuxAllow().then(show));
      again.addEventListener('click', check);
      host.appendChild(pane);
      check();
      return () => pane.remove();
    },
  };
}

/** The providers entry (C3): the language model provider in use, from Preferences, with a button that opens it there. */
function providersTab(openSettings: () => void): DockAppTab {
  return {
    id: 'providers', label: t('Providers'), icon: icon('genPlug', 13),
    mount(host) {
      const pane = el(`<div class="cv-panel-section"><span class="cv-note"></span><div><button type="button" class="cv-btn"></button></div></div>`);
      const said = q(pane, '.cv-note');
      const open = q<HTMLButtonElement>(pane, '.cv-btn');
      setText(open, t('Language Models...'));
      open.addEventListener('click', () => openSettings());
      host.appendChild(pane);
      void api.llmStatus().then((st) => {
        const row = st?.rows.find((r) => r.id === st.active);
        setText(said, row ? t(`In use: ${row.name} (${row.model}).`) : t('No language model provider is set up yet: OpenCode, OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama, LM Studio or your own.'));
      });
      return () => pane.remove();
    },
  };
}

const BLOCKED = 'formvis.agentsBlocked';
interface Question { id: string; tool: string; client: string; wait: number }
const adders: Array<(r: ConsentRequest) => void> = [];
const withdrawers: Array<(id: string) => void> = [];
const early: ConsentRequest[] = [];
const open = new Map<string, ConsentRequest>();
const legacyBlocked = (): boolean => { try { return localStorage.getItem(BLOCKED) === '1'; } catch { return false; } };
let isBlocked = legacyBlocked();
let watching = 0;
type Program = 'claude' | 'codex' | 'cursor';
interface Told { said?: unknown; finding?: unknown }
const told: Partial<Record<Program, { said: string; finding: string }>> = {};
let lastProgram: Program = 'claude';
const tell = (kind: Program, status: object | null | undefined): void => {
  const st = status as Told | null | undefined;
  if (st && typeof st.said === 'string' && typeof st.finding === 'string' && st.finding !== 'runs') told[kind] = { said: st.said, finding: st.finding };
  else if (st) delete told[kind];
};
const ownWords = (key: string): string | null => {
  if (key === 'claude' || key === 'codex' || key === 'cursor') { lastProgram = key; return null; }
  const name = NAMES.get(key);
  if (name) return name;
  if (key === 'notInstalled') return told.claude?.said ?? null;
  if (key === 'programMissing') return told[lastProgram]?.said ?? null;
  if (key === 'missing' && told.claude?.finding === 'broken') return 'Claude Code does not start';
  return null;
};
const post =(path: string, body: unknown): Promise<Response> => fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const reply = (id: string, result: Record<string, boolean>): Promise<void> => post('/api/mcp/bridge/result', { id, result }).then(() => undefined);
const drop = (id: string): void => { if (open.delete(id)) for (const w of withdrawers) w(id); };
const questions = async (): Promise<Question[]> => {
  const r = await fetch('/api/mcp/bridge/questions');
  if (!r.ok) throw new Error(r.statusText);
  return ((await r.json()) as { questions?: Question[] }).questions ?? [];
};
const watch = (): void => {
  if (watching || !open.size) return;
  watching = window.setInterval(() => {
    if (!open.size) { window.clearInterval(watching); watching = 0; return; }
    void questions().then((list) => { const live = new Set(list.map((x) => x.id)); for (const id of [...open.keys()]) if (!live.has(id)) drop(id); }, () => undefined);
  }, 2000);
};

export const outsideAgents = {
  blocked: (): boolean => isBlocked,
  adopt(stored: boolean): void {
    const legacy = legacyBlocked();
    isBlocked = stored || legacy;
    if (legacy && !stored) void outsideAgents.set('blocked');
  },
  arrive(id: string, tool: string, client: string, seconds = 0): void {
    if (isBlocked) { void reply(id, { allowed: false }).catch(() => undefined); return; }
    if (open.has(id)) return;
    const request: ConsentRequest = {
      id, agent: client, what: tool ? `use ${tool.replace(/_/g, ' ')}` : 'make changes', offers: ['deny', 'once', 'always'], always: client ? 'agent' : 'all', escape: 'deny',
      ...(seconds > 0 ? { expires: Date.now() + seconds * 1000 } : {}),
    };
    open.set(id, request);
    watch();
    if (adders.length) for (const h of adders) h(request); else early.push(request);
  },
  subscribe(add: (r: ConsentRequest) => void, withdraw: (id: string) => void): void {
    adders.push(add);
    withdrawers.push(withdraw);
    for (const r of early.splice(0)) add(r);
    void outsideAgents.recover();
  },
  async recover(): Promise<void> {
    try { for (const x of await questions()) outsideAgents.arrive(x.id, x.tool, x.client, x.wait); } catch { return; }
  },
  async answer(id: string, choice: ConsentChoice): Promise<void> {
    const request = open.get(id);
    open.delete(id);
    const yes = { allowed: true, once: true };
    if (choice === 'always' && request?.agent) {
      const kept = await post('/api/agents/policy', { client: request.agent, policy: 'allow' }).then((r) => r.ok, () => false);
      if (kept) for (const [other, r] of [...open]) if (r.agent === request.agent) { void reply(other, yes).catch(() => undefined); drop(other); }
    } else if (choice === 'always') await outsideAgents.set('allowed');
    await reply(id, choice === 'deny' ? { allowed: false } : yes);
  },
  async get(): Promise<StoredChoiceState> {
    let changedOutside = false;
    try {
      const s = (await (await fetch('/api/agents')).json()) as { sealBroken?: unknown; blocked?: unknown };
      changedOutside = s.sealBroken === true;
      if (typeof s.blocked === 'boolean') isBlocked = s.blocked || legacyBlocked();
    } catch { changedOutside = false; }
    return { value: isBlocked ? 'blocked' : loadPrefs().agentsAllowed ? 'allowed' : 'ask', changedOutside };
  },
  async set(value: StoredChoice): Promise<void> {
    isBlocked = value === 'blocked';
    const kept = await post('/api/agents/blocked', { blocked: isBlocked }).then((r) => r.ok, () => false);
    try { if (isBlocked && !kept) localStorage.setItem(BLOCKED, '1'); else localStorage.removeItem(BLOCKED); } catch { isBlocked = value === 'blocked'; }
    if (isBlocked) for (const id of [...open.keys()]) { void reply(id, { allowed: false }).catch(() => undefined); drop(id); }
    if (loadPrefs().agentsAllowed !== (value === 'allowed')) savePrefs({ ...loadPrefs(), agentsAllowed: value === 'allowed' });
    window.dispatchEvent(new CustomEvent('formvis:agents', { detail: value === 'allowed' }));
  },
};

function socketChannel(socket: WebSocket): DockChannel {
  let data = (_chunk: string | Uint8Array): void => undefined;
  let exit = (): void => undefined;
  let closed = (): void => undefined;
  socket.binaryType = 'arraybuffer';
  socket.addEventListener('message', (msg) => {
    if (typeof msg.data === 'string') { data(msg.data); return; }
    try { if ((JSON.parse(new TextDecoder().decode(msg.data as ArrayBuffer)) as { type?: string }).type === 'exit') exit(); } catch { return; }
  });
  socket.addEventListener('close', () => closed());
  const send = (text: string): void => {
    if (socket.readyState === WebSocket.OPEN) socket.send(text);
    else if (socket.readyState === WebSocket.CONNECTING) socket.addEventListener('open', () => socket.send(text), { once: true });
  };
  return {
    send: (chunk) => send(JSON.stringify({ type: 'input', data: chunk })),
    resize: (cols, rows) => send(JSON.stringify({ type: 'resize', cols, rows })),
    onData: (handler) => { data = handler; },
    onExit: (handler) => { exit = handler; },
    onClose: (handler) => { closed = handler; },
    close: () => socket.close(),
  };
}

export function formvisDock(openSettings: () => void = () => undefined, layerOpen: () => boolean = () => false): DockAdapter<Extra> {
  const providers = providersTab(openSettings);
  const android = onAndroid() ? termuxTab() : null;
  return {
    words: {
      app: 'formvis', noun: 'picture', example: 'make the sky bluer', start: './formvis boot',
      lead: "Ask Claude about your picture in the line below: retouch it, remove an object, add text, resize, export. It works through formvis's tools, every change shows here and in the window, and each one can be undone.",
    },
    strings: {
      tourChatBody: 'Type what you want in this line, for example "make the sky bluer", and press Enter. Claude does it in formvis, and every change can be undone.',
      grok: 'Grok Build',
      tourClose: 'Skip',
      tourInstalledBody: `Claude Code is installed. The robot button here opens it; the first time, it may ask you to sign in. ${PROGRAM_LIST} each get a button of their own here when they are on this computer, and More agents installs any that are missing.`,
      tourReadyBody: `Claude Code is installed and signed in. The robot button here opens it when you want it to take on a bigger job. ${PROGRAM_LIST} each get a button of their own here when they are on this computer, and More agents installs any that are missing.`,
    },
    placement: {
      mode: 'own',
      storage: { key: DOCK_KEY, legacy: jsonLegacy(['formvis.terminal']) },
      sizes: { minHeight: 120, maxHeightShare: 0.7, defaultHeight: 280, minWidth: 320, maxWidthShare: 0.6, defaultWidth: 440 },
    },
    firstRun: () => {
      if (anyDialogOpen()) return false;
      setDockTourSeen(true);
      return true;
    },
    isDockChord: (e) => (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.code === 'KeyJ' && !(layerOpen() && !(e.target instanceof Element && e.target.closest('.ft-dock'))),
    chordLabel: () => `${isMac ? 'Cmd' : 'Ctrl'}+J`,
    passKey: (e) => e.key === 'F1' || ((e.metaKey || e.ctrlKey) && (e.key === ',' || (e.altKey && e.code === 'KeyJ'))),
    // Android: no desktop programs (Cursor, Antigravity, Ollama, the shell and Claude's own tab); the Termux agents instead.
    tabs: () => (android ? { builtin: [], own: [android, providers] } : { builtin: ['chat', 'shell', 'claude', 'codex', 'opencode', 'grok', 'cursor', 'antigravity', 'ollama'], own: [providers] }),
    classes: { iconButton: 'cv-tt-btn', button: 'cv-btn', primaryButton: 'cv-btn-primary', input: 'cv-input', select: 'cv-select', note: 'cv-note' },
    t: (key, english) => ownWords(key) ?? t(english.replace(/\{(app|noun|start)\}/g, (_m, name: string) => ({ app: 'formvis', noun: 'picture', start: './formvis boot' })[name] ?? '')),
    onTheme: (handler) => { document.addEventListener('nm:ui-settings-changed', handler); },
    keyHeaders: (): Record<string, string> => {
      try { const key = sessionStorage.getItem('formvis-window-key'); return key ? { 'X-Formvis-Window-Key': key } : {}; } catch { return {}; }
    },
    errors: {
      message: (err) => (err instanceof ApiError ? err.message : null),
      kind: (err) => {
        if (err instanceof TypeError) return 'unreachable';
        if (!(err instanceof ApiError)) return null;
        if (err.status === 403) return 'refused';
        if ((err.status === 404 || err.status === 405) && /^(Not Found|Method Not Allowed)$/i.test(err.message)) return 'oldEngine';
        return /not installed|was not found\. Looked in|but does not start/i.test(err.message) ? 'notInstalled' : err.status === 502 || err.status === 503 || err.status === 504 ? 'unreachable' : null;
      },
    },
    terminal: {
      list: () => api.terminals(),
      open: async (kind, o) => {
        if (kind === 'shell') return api.openTerminal(o.cols, o.rows);
        if (kind === 'claude') return api.openClaude({ prompt: o.prompt, resume: o.resume, cols: o.cols, rows: o.rows });
        const r = await fetch('/api/terminal/agent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, cols: o.cols, rows: o.rows }) });
        const body = (await r.json().catch(() => ({}))) as { detail?: unknown } & DockTerminal;
        if (!r.ok) throw new ApiError(typeof body.detail === 'string' ? body.detail : r.statusText, r.status);
        return body;
      },
      restart: (id) => api.restartTerminal(id),
      close: (id) => api.closeTerminal(id),
      channel: (id) => socketChannel(socketTo(`/terminal/${id}/stream`)),
    },
    install: async (kind, o) => {
      const r = await post('/api/agents/install', { kind, cols: o.cols, rows: o.rows });
      const body = (await r.json().catch(() => ({}))) as { detail?: unknown } & DockTerminal;
      if (!r.ok) throw new ApiError(typeof body.detail === 'string' ? body.detail : r.statusText, r.status);
      return body;
    },
    agentStatus: async () => {
      let now: (Partial<DockProgramStatus> & { agents?: DockAgentStatus }) | null = null;
      try { const r = await fetch('/api/claude-code/status'); now = r.ok ? (await r.json()) as Partial<DockProgramStatus> & { agents?: DockAgentStatus } : null; } catch { now = null; }
      if (!now) {
        const old = await api.claudeStatus();
        tell('claude', old);
        return old ? { claude: { installed: old.installed === true, version: old.version ?? null, install: old.install || '', signedIn: old.signedIn ?? null } } : null;
      }
      tell('claude', now);
      tell('codex', now.agents?.codex);
      tell('cursor', now.agents?.cursor);
      const more = now.agents as Partial<Record<Extra, DockProgramStatus & Told>> | undefined;
      const noted = (st: DockProgramStatus & Told): DockProgramStatus => ({ ...st, ...(st.finding !== 'runs' && typeof st.said === 'string' ? { note: st.said } : {}) });
      const out: DockAgentStatus<Extra> = { ...(now.agents ?? {}) };
      for (const kind of EXTRA) { const st = more?.[kind]; if (st) out[kind] = noted(st); }
      return { ...out, claude: { installed: now.installed === true, version: now.version ?? null, install: now.install ?? '', signedIn: now.signedIn ?? null } };
    },
    chat: {
      status: async () => { const now = await api.claudeStatus(); tell('claude', now); return now; },
      start: (mode, fresh) => api.claudeStart(mode ?? 'ask', fresh),
      send: (text) => api.claudeSend(text),
      stop: () => api.claudeStop(),
      answer: (id, allow) => api.claudeAllow(id, allow),
      modes: ['ask', 'auto-edits', 'plan'],
      subscribe: (handlers) => {
        const socket = socketTo('/agent/claude/stream');
        socket.addEventListener('open', () => handlers.open());
        socket.addEventListener('message', (msg) => { try { handlers.event(JSON.parse(String(msg.data)) as DockChatEvent); } catch { return; } });
        socket.addEventListener('close', () => handlers.close());
        return () => socket.close();
      },
    },
    consent: { subscribe: (add, withdraw) => outsideAgents.subscribe(add, withdraw), answer: (id, choice) => outsideAgents.answer(id, choice) },
    storedChoice: { get: () => outsideAgents.get(), set: (value) => outsideAgents.set(value) },
    openSettings,
  };
}
