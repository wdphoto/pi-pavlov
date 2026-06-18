import type { ExtensionContext } from "@earendil-works/pi-coding-agent";
import type { AwaySignal } from "./decision.js";

const ENABLE_FOCUS_EVENTS = "\x1b[?1004h";
const DISABLE_FOCUS_EVENTS = "\x1b[?1004l";
const FOCUS_IN = "\x1b[I";
const FOCUS_OUT = "\x1b[O";
const FOCUS_EVENT_RE = /\x1b\[[IO]/g;

export type FocusState = "focused" | "unfocused" | "unknown";

export class TerminalFocusTracker {
	private unsubscribe: (() => void) | undefined;
	private reportingEnabled = false;
	private sawEvent = false;
	private focused: boolean | undefined;
	private lastFocusEventAt: number | undefined;
	private unfocusedSince: number | undefined;
	private unavailableReason: string | undefined;
	private onChange: (() => void) | undefined;

	start(ctx: ExtensionContext, onChange?: () => void): void {
		this.stop();
		this.resetState();
		this.onChange = onChange;

		if (ctx.mode !== "tui") {
			this.unavailableReason = `not available in ${ctx.mode} mode`;
			return;
		}

		if (!process.stdout.isTTY) {
			this.unavailableReason = "stdout is not a TTY";
			return;
		}

		this.unsubscribe = ctx.ui.onTerminalInput((data) => this.handleInput(data));

		try {
			process.stdout.write(ENABLE_FOCUS_EVENTS);
			this.reportingEnabled = true;
		} catch (error) {
			this.unavailableReason = error instanceof Error ? error.message : String(error);
			this.unsubscribe?.();
			this.unsubscribe = undefined;
		}
	}

	stop(): void {
		this.unsubscribe?.();
		this.unsubscribe = undefined;

		if (this.reportingEnabled) {
			try {
				process.stdout.write(DISABLE_FOCUS_EVENTS);
			} catch {
				// Best effort only. Focus tracking must never break Pi shutdown/reload.
			}
		}

		this.reportingEnabled = false;
		this.onChange = undefined;
	}

	toAwaySignal(now = Date.now()): AwaySignal {
		if (this.focused === undefined) return { available: false };
		if (this.focused) return { available: true, inactiveMs: 0 };
		return {
			available: true,
			inactiveMs: this.unfocusedSince === undefined ? 0 : Math.max(0, now - this.unfocusedSince),
		};
	}

	getState(): FocusState {
		if (this.focused === undefined) return "unknown";
		return this.focused ? "focused" : "unfocused";
	}

	getStatus(now = Date.now()): string[] {
		const lines = [
			`focus reporting: ${this.reportingEnabled ? "enabled" : "disabled"}`,
			`focus state: ${this.getState()}`,
		];

		if (this.unavailableReason) lines.push(`focus unavailable: ${this.unavailableReason}`);
		if (this.reportingEnabled && !this.sawEvent) lines.push("focus events: waiting for first terminal report");
		if (!this.focused && this.unfocusedSince !== undefined) {
			lines.push(`unfocused for: ${formatDuration(Math.max(0, now - this.unfocusedSince))}`);
		}
		if (this.lastFocusEventAt !== undefined) {
			lines.push(`last focus event: ${formatDuration(Math.max(0, now - this.lastFocusEventAt))} ago`);
		}

		return lines;
	}

	private handleInput(data: string): { consume?: boolean; data?: string } | undefined {
		let sawFocusSequence = false;
		let remaining = "";
		let cursor = 0;

		for (const match of data.matchAll(FOCUS_EVENT_RE)) {
			const index = match.index ?? 0;
			remaining += data.slice(cursor, index);
			cursor = index + match[0].length;
			sawFocusSequence = true;
			if (match[0] === FOCUS_IN) this.recordFocusEvent(true);
			if (match[0] === FOCUS_OUT) this.recordFocusEvent(false);
		}

		if (!sawFocusSequence) return undefined;

		remaining += data.slice(cursor);
		return remaining.length === 0 ? { consume: true } : { data: remaining };
	}

	private recordFocusEvent(focused: boolean): void {
		const now = Date.now();
		this.sawEvent = true;
		this.focused = focused;
		this.lastFocusEventAt = now;
		this.unfocusedSince = focused ? undefined : now;
		this.onChange?.();
	}

	private resetState(): void {
		this.sawEvent = false;
		this.focused = undefined;
		this.lastFocusEventAt = undefined;
		this.unfocusedSince = undefined;
		this.unavailableReason = undefined;
	}
}

function formatDuration(ms: number): string {
	if (ms < 1_000) return `${ms}ms`;
	const seconds = Math.round(ms / 1_000);
	if (seconds < 60) return `${seconds}s`;
	const minutes = Math.floor(seconds / 60);
	const rest = seconds % 60;
	return rest === 0 ? `${minutes}m` : `${minutes}m ${rest}s`;
}
