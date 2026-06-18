export type TriggerMode =
	| "off"
	| "long-only"
	| "inactive-only"
	| "long-or-inactive"
	| "long-and-inactive";

export type PavlovConfig = {
	enabled: boolean;
	mode: TriggerMode;
	thresholdMs: number;
	inactiveDelayMs: number;
};

export type AwaySignal = {
	available: boolean;
	inactiveMs?: number;
};

export type NotificationDecision = {
	shouldNotify: boolean;
	reason: string;
	elapsedMs: number;
	longEnough: boolean;
	inactiveEnough: boolean;
};

export function decideNotification(args: {
	config: PavlovConfig;
	startedAt: number;
	now: number;
	away: AwaySignal;
}): NotificationDecision {
	const { config, startedAt, now, away } = args;
	const elapsedMs = Math.max(0, now - startedAt);
	const longEnough = elapsedMs >= config.thresholdMs;
	const inactiveEnough = away.available && (away.inactiveMs ?? 0) >= config.inactiveDelayMs;

	const skip = (reason: string): NotificationDecision => ({
		shouldNotify: false,
		reason,
		elapsedMs,
		longEnough,
		inactiveEnough,
	});

	const notify = (reason: string): NotificationDecision => ({
		shouldNotify: true,
		reason,
		elapsedMs,
		longEnough,
		inactiveEnough,
	});

	if (!config.enabled) return skip("disabled");
	if (config.mode === "off") return skip("mode is off");

	switch (config.mode) {
		case "long-only":
			return longEnough ? notify("long task completed") : skip("task was too short");
		case "inactive-only":
			if (!away.available) return skip("inactive/out-of-focus signal unavailable");
			return inactiveEnough
				? notify("user appears inactive")
				: skip("user was not inactive long enough");
		case "long-or-inactive":
			if (longEnough) return notify("long task completed");
			if (!away.available) return skip("task was too short and inactive signal unavailable");
			return inactiveEnough
				? notify("user appears inactive")
				: skip("task was too short and user was not inactive long enough");
		case "long-and-inactive":
			if (!longEnough) return skip("task was too short");
			if (!away.available) return skip("inactive/out-of-focus signal unavailable");
			return inactiveEnough
				? notify("long task completed while user appears inactive")
				: skip("user was not inactive long enough");
	}
}
