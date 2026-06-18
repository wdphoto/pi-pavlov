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
- macOS default sound via `afplay` using `/System/Library/Sounds/Ping.aiff`, with terminal bell as a last fallback.
- Config loading and validation.
- Footer status.
- Session command:
  - `/pavlov test` — play the selected cue immediately.
  - `/pavlov status` — show mode, threshold, focus state, sound path, config sources, warnings, and last result.
  - `/pavlov reload` — reload config files.
  - `/pavlov on` — enable for this session.
  - `/pavlov off` — disable for this session.

## Planned Features

- Optional notification fallback.
- User-configurable local sound files.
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
  "soundPath": "/System/Library/Sounds/Ping.aiff"
}
```

Supported modes:

```text
off, long-only, inactive-only, long-or-inactive, long-and-inactive
```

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

## Note on Sounds

Pavlov should not bundle copyrighted music or recognizable copyrighted riffs. Users may configure their own local audio or MIDI files.

## License

MIT
