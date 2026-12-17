# Manual: the Assistant, Agents and Automation

Asking FormVis to edit for you: the Assistant, the terminal dock, outside agents such as Claude Code, the command line, the Script Console, plugins and extensions. Back to [[User-Manual]].

## The Assistant

**Window > Assistant** (Alt+Ctrl+J) is a chat beside the canvas that edits the open document: add and change layers, select, fill, add adjustments, place images, undo and generate.
- Each command it runs is its own row with its status and an Undo for that step.
- **Plan first** shows a numbered plan, which you run or cancel before anything changes.
- **Undo This Turn** takes back everything since your last message.
- It uses the language model set in Preferences > Plugins > Prompts: a ready-made provider (OpenCode, OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama, LM Studio) or your own OpenAI-compatible service. A local model must support tool calling.

## The terminal dock

**Window > Terminal** (Ctrl+J, Cmd+J on a Mac, when no layer is open or the dock has focus; with a layer open Ctrl+J is Layer via Copy) opens a dock along the bottom of the window. The side button in its head moves it to a column on the right. Programs keep running while it is hidden.

| Tab | What it is |
| --- | --- |
| Chat | Type a request in the ask bar; it edits through the same tools outside agents use. Choose Ask (each change waits for Allow or Deny), Auto-accept edits, or Plan. Stop ends the turn; New Chat starts over |
| Shell | A shell in the FormVis folder, with `./formvis` on the path. The plus button (or Window > New Terminal) opens another |
| Claude Code | Window > Claude Code runs it with FormVis's tools attached, if it is installed and signed in |
| Codex, OpenCode, Grok Build, Cursor, Antigravity | Each when installed; a missing one has an Install button that shows and runs the maker's install command. Grok Build needs a SuperGrok or X Premium+ plan |
| Ollama | Runs the model chosen for Ollama in Preferences; it has no FormVis tools |
| Providers | Which language model provider is in use, and a link to its settings |

Keys typed in the dock stay in the dock. The menu button in its head has Show me around, which replays the short guide.

## Outside agents

Claude Code, Codex, OpenCode, Grok Build, Cursor and Antigravity can edit what is open in FormVis when you ask them in plain words.

1. Set them up once: in the FormVis folder, run `./formvis agents install` (or `formvis agents install` with the installed app). Window > Agent Connect shows the line to paste into any other MCP client.
2. Ask the agent. FormVis starts itself if needed, opens a window if none is open, and asks you before the agent changes anything.

**Preferences > Plugins > Outside agents** decides whether other programs may change your pictures: **Ask** (the default), **Allowed** or **Blocked**. On Ask, a box names the agent and the request, with Deny, Allow once and Always allow. Deny refuses that agent for ten minutes. Blocked refuses every outside agent, and the picture tools of FormVis's own Claude Code tabs and Chat, until you change it.

**Window > Agent Connect** has a master switch, a row per agent with its own policy (Allow, Ask, Deny), an approval sheet for steps that write files or cannot be undone (they time out after two minutes), and an activity feed. **Follow Agent** moves the view to what each step touched; **Stop** cancels what the agent is doing.

Every agent change is an undoable step, anything that costs money asks you first, your keys are never shown, and only this computer can connect. On Android there is no MCP server for outside agents; Termux agents are covered in [[Manual-Android-and-Touch]].

## The command line

Every menu, tool and option is a command with an id.

```sh
./formvis cli list blur                 # find commands
./formvis cli describe adjust.apply     # what a command takes
./formvis cli run filter.apply kind=gaussianBlur radius=8
./formvis cli process photos/ --out done --format jpg --action "Web Export"
./formvis cli convert in.tga out.png
```

A command that undo cannot reverse runs only with `--yes`. The window has to be open, or add `--headless` (which needs Outside agents set to Allowed first, since nobody can answer a question). `./formvis cli <command> --help` explains each one; `docs/MANUAL.md` has the full JSON-lines session.

## Script Console

**Window > Script Console...** runs JavaScript against FormVis: `formvis.run(id, args)`, `formvis.commands()`, `formvis.api` and `formvis.log(...)`. It has the same reach as a plugin: it cannot read your keys or files.

## Launch arguments

The installed app opens pictures named on its command line, then runs `--command <id>`, `--action <name>` and `--script <file>` in order, for example `formvis photo.jpg --action "Web Export" --command save`.

## Plugins

**Plugins > Manage Plugins...** adds a plugin (a JavaScript file), turns plugins on and off, and removes them. Their commands appear in the Plugins menu. A plugin runs in a sandbox and changes the document only through FormVis's tools, each change undoable. Add only plugins you trust.

## Extensions

Extensions are add-ons that FormPortal installs and that work in every Form app. The **Extensions** menu lists their commands, then Extensions Panel, Reload Extensions and Manage in FormPortal. The first time a version runs, FormVis asks once and lists what it asks for; Allow is remembered for that version. An extension reaches the document only through FormVis's commands, one undoable step per change, and cannot reach the internet or your files unless you pick them.

## Related

[[Agents-and-MCP]] · [[Terminal]] · [[Extensions]]
