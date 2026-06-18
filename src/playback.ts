import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

export type PlaybackContext = {
	mode: string;
};

export type PlaybackResult = {
	played: boolean;
	backend: string;
	detail?: string;
};

export type PlaybackOptions = {
	wait?: boolean;
};

const MAC_SYSTEM_SOUND_DIR = "/System/Library/Sounds";
const SOUND_CUE_DEFINITIONS = {
	buoy: { file: "Submarine.aiff", label: "buoy alert" },
	ping: { file: "Ping.aiff", label: "ping" },
	glass: { file: "Glass.aiff", label: "glass" },
	hero: { file: "Hero.aiff", label: "hero" },
	pop: { file: "Pop.aiff", label: "pop" },
} as const;

export type SoundCue = keyof typeof SOUND_CUE_DEFINITIONS;

export const DEFAULT_SOUND_CUE: SoundCue = "buoy";
export const SOUND_CUES = SOUND_CUE_DEFINITIONS;
export const SOUND_CUE_NAMES = Object.keys(SOUND_CUES) as SoundCue[];

export function isSoundCue(value: string): value is SoundCue {
	return Object.hasOwn(SOUND_CUES, value);
}

export function getCuePath(cue: SoundCue): string {
	return `${MAC_SYSTEM_SOUND_DIR}/${SOUND_CUES[cue].file}`;
}

export function describeSoundSelection(cue: SoundCue, soundPath?: string): string {
	if (soundPath) return `custom file ${soundPath}`;
	return `${SOUND_CUES[cue].label} (${getCuePath(cue)})`;
}

const MAC_AFPLAY = "/usr/bin/afplay";
const MAC_OSASCRIPT = "/usr/bin/osascript";

function spawnSound(
	command: string,
	args: string[],
	backend: string,
	options: PlaybackOptions = {},
): Promise<PlaybackResult> {
	return new Promise((resolve) => {
		let settled = false;

		const finish = (result: PlaybackResult) => {
			if (settled) return;
			settled = true;
			resolve(result);
		};

		try {
			const child = spawn(command, args, {
				detached: !options.wait,
				stdio: "ignore",
			});

			child.once("error", (error) => {
				finish({ played: false, backend, detail: error.message });
			});

			if (!options.wait) {
				child.unref();
				finish({ played: true, backend });
				return;
			}

			child.once("close", (code, signal) => {
				if (code === 0) {
					finish({ played: true, backend, detail: "exit 0" });
					return;
				}

				finish({
					played: false,
					backend,
					detail: signal ? `signal ${signal}` : `exit ${code ?? "unknown"}`,
				});
			});
		} catch (error) {
			finish({
				played: false,
				backend,
				detail: error instanceof Error ? error.message : String(error),
			});
		}
	});
}

function ringTerminalBell(ctx: PlaybackContext): PlaybackResult {
	if (ctx.mode !== "tui" || !process.stdout.isTTY) {
		return { played: false, backend: "terminal bell", detail: "not a TUI terminal" };
	}

	try {
		process.stdout.write("\x07");
		return { played: true, backend: "terminal bell" };
	} catch (error) {
		return {
			played: false,
			backend: "terminal bell",
			detail: error instanceof Error ? error.message : String(error),
		};
	}
}

export async function playSelectedSound(
	ctx: PlaybackContext,
	cue: SoundCue = DEFAULT_SOUND_CUE,
	soundPath?: string,
	options: PlaybackOptions = {},
): Promise<PlaybackResult> {
	const selectedPath = soundPath ?? getCuePath(cue);

	if (process.platform === "darwin") {
		if (existsSync(MAC_AFPLAY) && existsSync(selectedPath)) {
			return spawnSound(MAC_AFPLAY, [selectedPath], `afplay ${selectedPath}`, options);
		}

		if (existsSync(MAC_OSASCRIPT)) {
			return spawnSound(MAC_OSASCRIPT, ["-e", "beep"], "osascript beep", options);
		}
	}

	return ringTerminalBell(ctx);
}
