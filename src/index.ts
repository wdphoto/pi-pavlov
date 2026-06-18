import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { DEFAULT_CONFIG, loadConfig, type RuntimeConfig } from "./config.js";
import { decideNotification } from "./decision.js";
import { TerminalFocusTracker } from "./focus.js";
import { playSelectedSound } from "./playback.js";

type LastResult = {
	at: number;
	message: string;
};

function formatDuration(ms: number): string {
	if (ms < 1_000) return `${ms}ms`;
	const seconds = Math.round(ms / 1_000);
	if (seconds < 60) return `${seconds}s`;
	const minutes = Math.floor(seconds / 60);
	const rest = seconds % 60;
	return rest === 0 ? `${minutes}m` : `${minutes}m ${rest}s`;
}

function canUseUi(ctx: ExtensionContext): boolean {
	return ctx.hasUI;
}

function statusLine(config: RuntimeConfig, focus: TerminalFocusTracker): string {
	if (!config.enabled) return "pavlov: off";
	return `pavlov: ${config.mode} ${focus.getState()}`;
}

function buildStatus(args: {
	config: RuntimeConfig;
	configSources: string[];
	configWarnings: string[];
	focus: TerminalFocusTracker;
	lastResult?: LastResult;
}): string {
	const { config, configSources, configWarnings, focus, lastResult } = args;
	return [
		`Pavlov is ${config.enabled ? "on" : "off"}`,
		`mode: ${config.mode}`,
		`threshold: ${formatDuration(config.thresholdMs)}`,
		`inactive delay: ${formatDuration(config.inactiveDelayMs)}`,
		`sound: ${config.soundPath}`,
		...focus.getStatus(),
		`config: ${configSources.length > 0 ? configSources.join(", ") : "defaults"}`,
		`warnings: ${configWarnings.length > 0 ? configWarnings.join("; ") : "none"}`,
		`last result: ${lastResult?.message ?? "none"}`,
	].join("\n");
}

function parsePavlovAction(args: string): string {
	const tokens = args.trim().toLowerCase().split(/\s+/).filter(Boolean);
	if (tokens[0] === "pavlov" || tokens[0] === "/pavlov") tokens.shift();
	return tokens[0] ?? "status";
}

export default function pavlov(pi: ExtensionAPI) {
	let config: RuntimeConfig = { ...DEFAULT_CONFIG };
	let configSources: string[] = [];
	let configWarnings: string[] = [];
	const focus = new TerminalFocusTracker();
	let agentStartedAt: number | undefined;
	let lastResult: LastResult | undefined;

	function setLastResult(message: string): void {
		lastResult = { at: Date.now(), message };
	}

	function updateStatus(ctx: ExtensionContext): void {
		if (canUseUi(ctx)) ctx.ui.setStatus("pavlov", statusLine(config, focus));
	}

	async function reloadConfig(ctx: ExtensionContext): Promise<void> {
		const loaded = await loadConfig(ctx.cwd, ctx.isProjectTrusted());
		config = loaded.config;
		configSources = loaded.sources;
		configWarnings = loaded.warnings;
		updateStatus(ctx);

		if (canUseUi(ctx) && configWarnings.length > 0) {
			ctx.ui.notify(`Pavlov config warning: ${configWarnings.join("; ")}`, "warning");
		}
	}

	pi.on("session_start", async (_event, ctx) => {
		focus.start(ctx, () => updateStatus(ctx));
		await reloadConfig(ctx);
	});

	pi.on("agent_start", async () => {
		agentStartedAt = Date.now();
	});

	pi.on("agent_end", async (_event, ctx) => {
		const startedAt = agentStartedAt;
		agentStartedAt = undefined;

		if (startedAt === undefined) {
			setLastResult("skipped: missing agent start time");
			updateStatus(ctx);
			return;
		}

		const now = Date.now();
		const decision = decideNotification({
			config,
			startedAt,
			now,
			away: focus.toAwaySignal(now),
		});

		if (!decision.shouldNotify) {
			setLastResult(
				`skipped: ${decision.reason} after ${formatDuration(decision.elapsedMs)}`,
			);
			updateStatus(ctx);
			return;
		}

		const playback = await playSelectedSound(ctx, config.soundPath);
		setLastResult(
			`${playback.played ? "chimed" : "would chime"}: ${decision.reason} after ${formatDuration(decision.elapsedMs)} via ${playback.backend}`,
		);
		updateStatus(ctx);
	});

	pi.on("session_shutdown", async (_event, ctx) => {
		agentStartedAt = undefined;
		focus.stop();
		if (canUseUi(ctx)) ctx.ui.setStatus("pavlov", undefined);
	});

	pi.registerCommand("pavlov", {
		description: "Pavlov commands: status, test, reload, on, off",
		handler: async (args, ctx) => {
			const action = parsePavlovAction(args);

			if (action === "test") {
				const playback = await playSelectedSound(ctx, config.soundPath, { wait: true });
				setLastResult(
					playback.played
						? `manual test cue played via ${playback.backend}`
						: `manual test failed via ${playback.backend}${playback.detail ? `: ${playback.detail}` : ""}`,
				);
				updateStatus(ctx);
				if (canUseUi(ctx)) {
					ctx.ui.notify(
						playback.played
							? `Pavlov test cue played via ${playback.backend}`
							: `Pavlov test failed via ${playback.backend}${playback.detail ? `: ${playback.detail}` : ""}`,
						playback.played ? "info" : "warning",
					);
				}
				return;
			}

			if (action === "status") {
				updateStatus(ctx);
				if (canUseUi(ctx)) {
					ctx.ui.notify(
						buildStatus({ config, configSources, configWarnings, focus, lastResult }),
						"info",
					);
				}
				return;
			}

			if (action === "reload") {
				await reloadConfig(ctx);
				setLastResult("config reloaded");
				if (canUseUi(ctx)) ctx.ui.notify("Pavlov config reloaded", "info");
				return;
			}

			if (action === "on") {
				config.enabled = true;
				setLastResult("enabled for this session");
				updateStatus(ctx);
				if (canUseUi(ctx)) ctx.ui.notify("Pavlov enabled", "info");
				return;
			}

			if (action === "off") {
				config.enabled = false;
				setLastResult("disabled for this session");
				updateStatus(ctx);
				if (canUseUi(ctx)) ctx.ui.notify("Pavlov disabled", "info");
				return;
			}

			if (canUseUi(ctx)) {
				ctx.ui.notify("Usage: /pavlov status | test | reload | on | off", "warning");
			}
		},
	});
}
