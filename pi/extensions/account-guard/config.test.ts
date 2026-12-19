import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { choosePolicy, loadConfig, parseConfig } from "./config.js";

const env = { HOME: "/Users/alice" } as NodeJS.ProcessEnv;

const config = parseConfig(
	{
		command: "~/.local/bin/account-guard",
		providers: { openai: "~/.config/account-guard/work.json", "openai-codex": "~/p.json" },
		cwd: [
			{ path: "~/work/personal-corner/", policy: "~/p.json" },
			{ path: "~/work", policy: "~/.config/account-guard/work.json" },
		],
		default: "~/p.json",
	},
	env,
);

describe("account-guard policy choice", () => {
	it("uses the policy mapped to the active provider, whatever the cwd", () => {
		expect(choosePolicy(config, "openai", "/Users/alice/dev/hub")).toBe(
			"/Users/alice/.config/account-guard/work.json",
		);
		expect(choosePolicy(config, "openai-codex", "/Users/alice/work/repo")).toBe(
			"/Users/alice/p.json",
		);
	});

	it("follows the first cwd rule containing the cwd for an unmapped provider", () => {
		expect(choosePolicy(config, "anthropic", "/Users/alice/work/personal-corner/x")).toBe(
			"/Users/alice/p.json",
		);
		expect(choosePolicy(config, "anthropic", "/Users/alice/work")).toBe(
			"/Users/alice/.config/account-guard/work.json",
		);
		expect(choosePolicy(config, undefined, "/Users/alice/work/repo")).toBe(
			"/Users/alice/.config/account-guard/work.json",
		);
	});

	it("falls back to default when no rule contains the cwd, without prefix matches", () => {
		expect(choosePolicy(config, "deepseek", "/Users/alice/workshop")).toBe("/Users/alice/p.json");
		expect(choosePolicy(config, "deepseek", "/tmp")).toBe("/Users/alice/p.json");
	});

	it("does not treat inherited object keys as provider mappings", () => {
		expect(choosePolicy(config, "constructor", "/Users/alice/work/repo")).toBe(
			"/Users/alice/.config/account-guard/work.json",
		);
	});
});

describe("account-guard config", () => {
	it("expands ~ in the command and every policy and path", () => {
		expect(config.command).toBe("/Users/alice/.local/bin/account-guard");
		expect(config.cwd[0]).toEqual({
			path: "/Users/alice/work/personal-corner",
			policy: "/Users/alice/p.json",
		});
	});

	it("requires a command and a default, and rejects relative paths and unknown keys", () => {
		expect(() => parseConfig({ default: "/p.json" }, env)).toThrow(/command/);
		expect(() => parseConfig({ command: "/g" }, env)).toThrow(/default/);
		expect(() => parseConfig({ command: "guard", default: "/p.json" }, env)).toThrow(/absolute/);
		expect(() => parseConfig({ command: "/g", default: "/p.json", extra: 1 }, env)).toThrow();
	});

	it("loads as absent, invalid or ready from the settings file", () => {
		const dir = mkdtempSync(path.join(tmpdir(), "account-guard-config-"));
		const file = path.join(dir, "settings.json");
		expect(loadConfig(file, env)).toEqual({ kind: "absent" });

		writeFileSync(file, "{ not json");
		const invalid = loadConfig(file, env);
		expect(invalid.kind).toBe("invalid");
		expect(invalid.kind === "invalid" && invalid.error).toContain(file);

		writeFileSync(file, JSON.stringify({ command: "/g", default: "~/p.json" }));
		expect(loadConfig(file, env)).toEqual({
			kind: "ready",
			config: { command: "/g", providers: {}, cwd: [], default: "/Users/alice/p.json" },
		});
	});
});
