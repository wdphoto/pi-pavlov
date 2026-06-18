# AGENTS.md

Concise blueprint **pi-pavlov**.

## What Pavlov Is

`pi-pavlov` is a Pi extension that plays a polite completion cue when Pi finishes work and the user is likely away.

Default behavior should be conservative: prefer long-and-inactive/out-of-focus alerts when a safe signal exists, and never interrupt or block Pi. Do not add an "always chime when done" mode. Do not add cooldown behavior unless the user explicitly chooses it later.

## Core Product Shape

- Pi extension written in TypeScript.
- Primary signal: `agent_start` records start time; `agent_end` decides whether to notify/chime.
- Default mode: `long-and-inactive` when terminal focus tracking is available.
- Default threshold: about 60 seconds.
- User command:
  - `/pavlov test` — try the cue immediately.
  - `/pavlov status` — show enabled state, mode, threshold, focus state, and last result.
  - `/pavlov on` / `/pavlov off` — session-level toggle.
- Trigger modes to support over time: `off`, `long-only`, `inactive-only`, `long-or-inactive`, `long-and-inactive`.
- Inactivity/out-of-focus alerts should support a delay, e.g. only count the user as away after 30 seconds out of focus.
- Focus tracking uses terminal mode 1004 focus events in TUI mode, with Ghostty as the MVP supported terminal. Keep support best-effort and cleanly disable it on `session_shutdown`.
- Optional later signal: user-configurable task listeners for long-running tool executions, especially shell commands like tests/builds.

## Audio / Notification Strategy

Playback must be async and best-effort. Failures should be quiet or reported through Pi UI, never thrown from event handlers.

Backend preference in `auto` mode:

1. User-configured `playCommand` when allowed.
2. macOS `afplay`.
3. Linux players such as `paplay`, `aplay`, `pw-play`, `ffplay`, `mpv`, or `play`.
4. Windows / WSL PowerShell WAV playback where practical.
5. Terminal notifications such as OSC 777 or Kitty OSC 99.
6. Terminal bell (`\x07`) as the final fallback.

Do not ship copyrighted music, recognizable copyrighted riffs, lyrics, tabs, or transcriptions. User-supplied local audio/MIDI files are fine.

## Config Rules

Likely user config:

- `~/.pi/agent/extensions/pi-pavlov/config.json`
- `~/.pi/sounds/...` for user sound files

Optional project config:

- `.pi/pi-pavlov.json`
- `.pi/pavlov.json`

Only honor project-local config when the project is trusted. Never allow untrusted project config to provide arbitrary executable commands.

Do not modify `~/.pi/` unless the user explicitly asks.

## Implementation Notes

- Keep dependencies minimal.
- Separate pure logic where useful: config validation, trigger decisions, backend selection, Pi event wiring.
- Clean timers/process state on `session_shutdown`.
- Test local development with `pi -e ./pavlov/index.ts` or the chosen extension entrypoint. The `pavlov/index.ts` wrapper keeps Pi's extension list label as `pavlov` instead of `src`.
- Before coding against Pi APIs, read the local Pi extension docs and relevant examples listed in the project TODO.
