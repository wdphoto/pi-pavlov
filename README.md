# pi-pavlov

A small Pi extension that plays a friendly completion cue when Pi finishes work and you are likely away.

Think: Pavlov for Pi — a polite chime when it is worth coming back to the terminal.

## Status

Minimal extension implemented. Current default mode is `long-and-inactive` using terminal focus events when available. Ghostty is the MVP focus-tracking target.

## Current Features

- Chimes only after meaningful work, never merely every time the agent is done.
- Tracks `agent_start`/`agent_end` elapsed time.
- Tracks terminal focus/inactivity via xterm focus events (`CSI ? 1004 h`) in TUI mode.
- Default mode: `long-and-inactive`.
- Default threshold: `60s`.
- Default inactive delay: `30s`.
- Built-in cue choices on macOS via `afplay` using system sounds, with a buoy-ish default and terminal bell as a last fallback.
- Config loading and validation.
- Footer status.
- Session command:
  - `/pavlov test [cue]` — play the selected cue immediately, or preview a named cue.
  - `/pavlov status` — show mode, threshold, focus state, cue/sound, config sources, warnings, and last result.
  - `/pavlov cues` — list built-in cue choices.
  - `/pavlov cue <name>` — set a built-in cue for this session.
  - `/pavlov reload` — reload config files.
  - `/pavlov on` — enable for this session.
  - `/pavlov off` — disable for this session.

## Planned Features

- Optional notification fallback.
- Persistent custom-effect setup command that can ask for a local audio file and save it to user settings.
- User-configurable task listeners for tests, builds, installs, and typechecks.

## Config

User config is read from:

```text
~/.pi/agent/extensions/pi-pavlov/config.json
```

Project config is read only when the project is trusted:

```text
.pi/pi-pavlov.json
.pi/pavlov.json
```

Example:

```json
{
  "enabled": true,
  "mode": "long-and-inactive",
  "threshold": "60s",
  "inactiveDelay": "30s",
  "cue": "buoy"
}
```

Supported modes:

```text
off, long-only, inactive-only, long-or-inactive, long-and-inactive
```

Built-in cue choices:

```text
buoy, ping, glass, hero, pop
```

For a custom local audio file, set `soundPath` to an absolute path, or to a project-relative path in trusted project config. Custom MIDI/effects workflows are intentionally not part of the MVP yet.

## Focus Tracking

Pavlov enables standard terminal focus reporting in TUI mode:

```text
ESC[?1004h  enable
ESC[I       focus in
ESC[O       focus out
ESC[?1004l  disable
```

Ghostty is the MVP supported terminal. Other terminals may support the same protocol, but compatibility still needs validation.

## Development Use

```bash
npm install
npm run check
pi -e ./pavlov/index.ts
```

## License

MIT
