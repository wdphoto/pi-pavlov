import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, resolve } from "node:path";
import type { PavlovConfig, TriggerMode } from "./decision.js";
import { DEFAULT_SOUND_CUE, isSoundCue, SOUND_CUE_NAMES, type SoundCue } from "./playback.js";

export type RuntimeConfig = PavlovConfig & {
	cue: SoundCue;
	soundPath?: string;
};

export type LoadedConfig = {
	config: RuntimeConfig;
	sources: string[];
	warnings: string[];
};

export const DEFAULT_CONFIG: RuntimeConfig = {
	enabled: true,
	mode: "long-and-inactive",
	thresholdMs: 60_000,
	inactiveDelayMs: 30_000,
	cue: DEFAULT_SOUND_CUE,
};

const TRIGGER_MODES = new Set<TriggerMode>([
	"off",
	"long-only",
	"inactive-only",
	"long-or-inactive",
	"long-and-inactive",
]);

const USER_CONFIG_PATH = join(homedir(), ".pi", "agent", "extensions", "pi-pavlov", "config.json");
const PROJECT_CONFIG_PATHS = [join(".pi", "pi-pavlov.json"), join(".pi", "pavlov.json")];

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseDuration(value: unknown, key: string, warnings: string[]): number | undefined {
	if (typeof value === "number") {
		if (Number.isFinite(value) && value >= 0) return value;
		warnings.push(`${key} must be a non-negative number of milliseconds`);
		return undefined;
	}

	if (typeof value !== "string") {
		warnings.push(`${key} must be milliseconds or a duration string like "60s"`);
		return undefined;
	}

	const match = value.trim().match(/^(\d+(?:\.\d+)?)(ms|s|m)?$/i);
	if (!match) {
		warnings.push(`${key} duration is invalid: ${value}`);
		return undefined;
	}

	const amount = Number(match[1]);
	const unit = match[2]?.toLowerCase() ?? "ms";
	if (!Number.isFinite(amount) || amount < 0) {
		warnings.push(`${key} duration is invalid: ${value}`);
		return undefined;
	}

	switch (unit) {
		case "ms":
			return amount;
		case "s":
			return amount * 1_000;
		case "m":
			return amount * 60_000;
		default:
			warnings.push(`${key} duration unit is invalid: ${unit}`);
			return undefined;
	}
}

function applyConfigPatch(
	base: RuntimeConfig,
	patch: Record<string, unknown>,
	source: string,
	warnings: string[],
): RuntimeConfig {
	const next = { ...base };

	for (const key of Object.keys(patch)) {
		if (
			![
				"enabled",
				"mode",
				"thresholdMs",
				"threshold",
				"inactiveDelayMs",
				"inactiveDelay",
				"cue",
				"soundPath",
			].includes(key)
		) {
			warnings.push(`${source}: unknown config key ignored: ${key}`);
		}
	}

	if (typeof patch.enabled === "boolean") {
		next.enabled = patch.enabled;
	} else if (patch.enabled !== undefined) {
		warnings.push(`${source}: enabled must be boolean`);
	}

	if (typeof patch.mode === "string" && TRIGGER_MODES.has(patch.mode as TriggerMode)) {
		next.mode = patch.mode as TriggerMode;
	} else if (patch.mode !== undefined) {
		warnings.push(`${source}: mode must be one of ${[...TRIGGER_MODES].join(", ")}`);
	}

	if (patch.thresholdMs !== undefined || patch.threshold !== undefined) {
		const threshold = parseDuration(
			patch.thresholdMs ?? patch.threshold,
			`${source}: thresholdMs`,
			warnings,
		);
		if (threshold !== undefined) next.thresholdMs = threshold;
	}

	if (patch.inactiveDelayMs !== undefined || patch.inactiveDelay !== undefined) {
		const inactiveDelay = parseDuration(
			patch.inactiveDelayMs ?? patch.inactiveDelay,
			`${source}: inactiveDelayMs`,
			warnings,
		);
		if (inactiveDelay !== undefined) next.inactiveDelayMs = inactiveDelay;
	}

	if (typeof patch.cue === "string") {
		const cue = patch.cue.trim();
		if (isSoundCue(cue)) {
			next.cue = cue;
		} else {
			warnings.push(`${source}: cue must be one of ${SOUND_CUE_NAMES.join(", ")}`);
		}
	} else if (patch.cue !== undefined) {
		warnings.push(`${source}: cue must be one of ${SOUND_CUE_NAMES.join(", ")}`);
	}

	if (typeof patch.soundPath === "string" && patch.soundPath.trim() !== "") {
		const rawSoundPath = patch.soundPath.trim();
		const expandedSoundPath = rawSoundPath.replace(/^~(?=$|\/)/, homedir());
		next.soundPath = isAbsolute(expandedSoundPath)
			? expandedSoundPath
			: resolve(dirname(source), expandedSoundPath);
	} else if (patch.soundPath !== undefined) {
		warnings.push(`${source}: soundPath must be a non-empty string`);
	}

	return next;
}

async function readConfigFile(path: string): Promise<unknown> {
	return JSON.parse(await readFile(path, "utf8"));
}

export async function loadConfig(cwd: string, projectTrusted: boolean): Promise<LoadedConfig> {
	let config = { ...DEFAULT_CONFIG };
	const sources: string[] = [];
	const warnings: string[] = [];

	const paths: Array<{ path: string; project: boolean }> = [
		{ path: USER_CONFIG_PATH, project: false },
		...PROJECT_CONFIG_PATHS.map((path) => ({ path: resolve(cwd, path), project: true })),
	];

	for (const item of paths) {
		if (item.project && !projectTrusted) continue;
		if (!existsSync(item.path)) continue;

		try {
			const parsed = await readConfigFile(item.path);
			if (!isRecord(parsed)) {
				warnings.push(`${item.path}: config root must be an object`);
				continue;
			}

			config = applyConfigPatch(config, parsed, item.path, warnings);
			sources.push(item.path);
		} catch (error) {
			warnings.push(
				`${item.path}: ${error instanceof Error ? error.message : String(error)}`,
			);
		}
	}

	if (config.soundPath && !existsSync(config.soundPath)) {
		warnings.push(`soundPath does not exist: ${config.soundPath}`);
	}

	return { config, sources, warnings };
}
