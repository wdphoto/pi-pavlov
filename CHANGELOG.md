# CHANGELOG.md

Completed project work. TODO items move here when finished.

## Unreleased

- Laid out project documentation roles for AGENTS, README, TODO, and CHANGELOG.
- Captured the concise Pavlov blueprint for future coding agents.
- Seeded the initial user-facing README.
- Reduced TODO to the next implementation steps.
- Recorded product direction: no always-on-done mode; prefer conservative inactive/out-of-focus alerts.
- Added wishlist items for out-of-focus delay, user-configurable task listeners, and optional escalation reminders.
- Reviewed Pi extension/package docs and relevant notification/status examples before coding.
- Initialized the repository with a project `.gitignore`.
- Added package metadata, TypeScript config, and package-style Pi extension manifest.
- Implemented the first Pavlov extension entrypoint at `src/index.ts`.
- Added pure trigger decision logic at `src/decision.ts`.
- Wired `agent_start`, `agent_end`, and `session_shutdown`.
- Added elapsed-time threshold, macOS `afplay` playback, terminal bell fallback, footer status, and `/pavlov` subcommands: `test`, `status`, `on`, `off`.
- Removed cooldown behavior from the MVP; cooldown remains debatable and is not enabled yet.
- Changed the default macOS cue to `Ping.aiff` and made `/pavlov test` wait for playback completion so failures can be reported.
- Added config loading and validation from user config plus trusted project config.
- Added configurable `soundPath`, duration-string parsing, config warnings in `/pavlov status`, and `/pavlov reload`.
- Added `pavlov/index.ts` as the extension entry wrapper so Pi displays the extension as `pavlov` instead of `src` during development.
- Added MIT license metadata and license file.
- Added Ghostty-focused terminal focus tracking using mode 1004 focus events.
- Switched the default trigger mode to `long-and-inactive` with a 30s inactive delay.
- Updated `/pavlov status` to report terminal focus state and focus-event availability.
- Switched the MVP sound model from custom MIDI ideas to built-in cue names, defaulting to a buoy-ish cue.
- Added `/pavlov cues`, `/pavlov cue <name>`, and `/pavlov test [cue]` for quick cue previews and session-level selection.
- Kept custom audio as simple `soundPath` config for now and moved richer custom effects to the roadmap.
