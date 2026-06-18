# pi-pavlov

A small Pi extension that plays a friendly completion cue when Pi finishes work and you are likely away.

Think: Pavlov for Pi — a polite chime when it is worth coming back to the terminal.

## Status

Minimal extension implemented. Current default mode is `long-only` because Pi does not currently expose a safe focus/inactivity signal to this extension.

## Current Features

- Chimes only after meaningful work, never merely every time the agent is done.
- Tracks `agent_start`/`agent_end` elapsed time.
- Default threshold: `60s`.
- macOS default sound via `afplay` using `/System/Library/Sounds/Ping.aiff`, with terminal bell as a last fallback.
- Config loading and validation.
- Footer status.
- Session command:
  - `/pavlov test` — play the selected cue immediately.
  - `/pavlov status` — show mode, threshold, sound path, config sources, warnings, and last result.
  - `/pavlov reload` — reload config files.
  - `/pavlov on` — enable for this session.
  - `/pavlov off` — disable for this session.

## Planned Features

- Support out-of-focus/inactive alerts with an inactivity delay, e.g. only alert after 30s away.
- Prefer conservative `long-and-inactive` behavior when a safe focus/activity signal exists.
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
  "mode": "long-only",
  "threshold": "60s",
  "inactiveDelay": "30s",
  "soundPath": "/System/Library/Sounds/Ping.aiff"
}
```

Supported modes:

```text
off, long-only, inactive-only, long-or-inactive, long-and-inactive
```

## Development Use

```bash
npm install
npm run check
pi -e ./pavlov/index.ts
```

## Note on Sounds

Pavlov should not bundle copyrighted music or recognizable copyrighted riffs. Users may configure their own local audio or MIDI files.
