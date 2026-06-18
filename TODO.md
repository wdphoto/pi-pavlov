# TODO.md

Next steps only. Move completed items to `CHANGELOG.md`.

## Useful v1

- [ ] Add notification fallback.
- [ ] Add sound backend detection for Linux and Windows/WSL.
- [ ] Add a persistent custom-effect setup command that asks for a local audio file and saves `soundPath` to user settings.

## Later

- [ ] Research tmux focus-event passthrough and document required config/version behavior.
- [ ] Validate focus-event behavior in iTerm2, WezTerm, Kitty, Alacritty, Apple Terminal, and screen.
- [ ] Document terminal compatibility for focus/inactivity tracking, with tmux as a planned focus area.
- [ ] Add inactivity/away heuristic if Pi exposes a safe signal.
- [ ] Add user-configurable task listeners for long-running commands/tools such as tests, builds, installs, and typechecks.
- [ ] Add optional escalation reminders, e.g. a second reminder if the user remains away.
- [ ] Revisit richer custom effects after the core chime flow is reliable.
