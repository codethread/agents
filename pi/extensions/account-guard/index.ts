import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { choosePolicy, getSettingsPath, loadConfig } from "./config.js";
import { buildEvent, runGuard } from "./guard.js";

const DEBUG_FLAG = "debug-account-guard";

export default function accountGuard(pi: ExtensionAPI) {
	const settingsPath = getSettingsPath();
	const loaded = loadConfig(settingsPath);
	// No config: the guard is not wanted on this host, so it adds nothing to Pi.
	if (loaded.kind === "absent") return;

	pi.registerFlag(DEBUG_FLAG, {
		description:
			"Print the account-guard config and the policy for the current provider and cwd, then exit",
		type: "boolean",
		default: false,
	});

	pi.on("session_start", (_event, ctx) => {
		if (pi.getFlag(DEBUG_FLAG) !== true) return;
		const report =
			loaded.kind === "invalid"
				? { settings: settingsPath, error: loaded.error }
				: {
						settings: settingsPath,
						command: loaded.config.command,
						provider: ctx.model?.provider ?? null,
						cwd: ctx.cwd,
						policy: choosePolicy(loaded.config, ctx.model?.provider, ctx.cwd),
					};
		process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
		process.exit(0);
	});

	pi.on("tool_call", async (event, ctx) => {
		// A configured guard that cannot be read denies rather than silently letting calls through.
		if (loaded.kind === "invalid") return { block: true, reason: `account-guard: ${loaded.error}` };
		const { config } = loaded;
		const policy = choosePolicy(config, ctx.model?.provider, ctx.cwd);
		const verdict = await runGuard(
			config.command,
			policy,
			buildEvent(event.toolName, event.input, ctx.cwd),
			ctx.signal,
		);
		return verdict.allow ? undefined : { block: true, reason: verdict.reason };
	});
}
