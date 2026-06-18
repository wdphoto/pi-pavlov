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

export const DEFAULT_SOUND_PATH = "/System/Library/Sounds/Ping.aiff";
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
	soundPath = DEFAULT_SOUND_PATH,
	options: PlaybackOptions = {},
): Promise<PlaybackResult> {
	if (process.platform === "darwin") {
		if (existsSync(MAC_AFPLAY) && existsSync(soundPath)) {
			return spawnSound(MAC_AFPLAY, [soundPath], `afplay ${soundPath}`, options);
		}

		if (existsSync(MAC_OSASCRIPT)) {
			return spawnSound(MAC_OSASCRIPT, ["-e", "beep"], "osascript beep", options);
		}
	}

	return ringTerminalBell(ctx);
}
