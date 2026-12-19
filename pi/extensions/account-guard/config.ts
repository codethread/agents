import { readFileSync } from "node:fs";
import * as path from "node:path";
import { z } from "zod";

export interface CwdRule {
	path: string;
	policy: string;
}

export interface AccountGuardConfig {
	command: string;
	providers: Record<string, string>;
	cwd: CwdRule[];
	default: string;
}

/** What the settings file says: nothing (guard off), a usable config, or an error that blocks every call. */
export type LoadedConfig =
	| { kind: "absent" }
	| { kind: "ready"; config: AccountGuardConfig }
	| { kind: "invalid"; error: string };

const location = z.string().trim().min(1);

const configSchema = z
	.object({
		command: location,
		providers: z.record(z.string().trim().min(1), location).default({}),
		cwd: z.array(z.object({ path: location, policy: location }).strict()).default([]),
		default: location,
	})
	.strict();

export function getSettingsPath(env: NodeJS.ProcessEnv = process.env): string {
	return path.join(homeDir(env), ".pi", "agent", "extensions", "account-guard", "settings.json");
}

function homeDir(env: NodeJS.ProcessEnv): string {
	const home = env.HOME || env.USERPROFILE;
	if (!home) throw new Error("HOME is not set");
	return home;
}

function absolutePath(input: string, env: NodeJS.ProcessEnv): string {
	const expanded =
		input === "~" || input.startsWith("~/") ? path.join(homeDir(env), input.slice(1)) : input;
	if (!path.isAbsolute(expanded)) {
		throw new Error(`path "${input}" must be absolute or start with ~/`);
	}
	return path.normalize(expanded).replace(/(.)[\\/]+$/, "$1");
}

export function parseConfig(
	raw: unknown,
	env: NodeJS.ProcessEnv = process.env,
): AccountGuardConfig {
	const parsed = configSchema.safeParse(raw);
	if (!parsed.success) throw new Error(z.prettifyError(parsed.error));
	const { command, providers, cwd, default: fallback } = parsed.data;
	return {
		command: absolutePath(command, env),
		providers: Object.fromEntries(
			Object.entries(providers).map(([provider, policy]) => [provider, absolutePath(policy, env)]),
		),
		cwd: cwd.map((rule) => ({
			path: absolutePath(rule.path, env),
			policy: absolutePath(rule.policy, env),
		})),
		default: absolutePath(fallback, env),
	};
}

export function loadConfig(
	settingsPath = getSettingsPath(),
	env: NodeJS.ProcessEnv = process.env,
): LoadedConfig {
	let text: string;
	try {
		text = readFileSync(settingsPath, "utf-8");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return { kind: "absent" };
		return { kind: "invalid", error: `cannot read ${settingsPath}: ${message(error)}` };
	}
	try {
		return { kind: "ready", config: parseConfig(JSON.parse(text), env) };
	} catch (error) {
		return { kind: "invalid", error: `invalid config ${settingsPath}: ${message(error)}` };
	}
}

function message(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

function contains(root: string, cwd: string): boolean {
	const target = path.resolve(cwd);
	return (
		target === root || target.startsWith(root.endsWith(path.sep) ? root : `${root}${path.sep}`)
	);
}

/** The policy file for one tool call: the provider's mapping, else the first cwd rule containing cwd, else default. */
export function choosePolicy(
	config: AccountGuardConfig,
	provider: string | undefined,
	cwd: string,
): string {
	if (provider !== undefined && Object.hasOwn(config.providers, provider)) {
		return config.providers[provider]!;
	}
	return config.cwd.find((rule) => contains(rule.path, cwd))?.policy ?? config.default;
}
