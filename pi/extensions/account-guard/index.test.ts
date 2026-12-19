import { chmodSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import accountGuard from "./index.js";

type Handler = (event: unknown, ctx: unknown) => unknown;

interface FakePi {
	handlers: Map<string, Handler>;
	flags: string[];
	api: ExtensionAPI;
}

function fakePi(): FakePi {
	const handlers = new Map<string, Handler>();
	const flags: string[] = [];
	const api = {
		on: (name: string, handler: Handler) => handlers.set(name, handler),
		registerFlag: (name: string) => flags.push(name),
		getFlag: () => false,
	} as unknown as ExtensionAPI;
	return { handlers, flags, api };
}

let home: string;
let log: string;

/** A stub guard that records its argv and stdin, then exits with the code in $STUB_EXIT. */
function writeStub(): string {
	const stub = path.join(home, "stub-guard");
	writeFileSync(
		stub,
		`#!/bin/sh\nprintf '%s\\n' "$*" >> "${log}"\ncat >> "${log}"\nprintf '\\n' >> "${log}"\necho "$STUB_STDERR" >&2\nexit "$STUB_EXIT"\n`,
	);
	chmodSync(stub, 0o755);
	return stub;
}

function writeSettings(content: string) {
	const dir = path.join(home, ".pi", "agent", "extensions", "account-guard");
	mkdirSync(dir, { recursive: true });
	writeFileSync(path.join(dir, "settings.json"), content);
}

function load(): FakePi {
	const pi = fakePi();
	accountGuard(pi.api);
	return pi;
}

function call(
	pi: FakePi,
	ctx: { provider?: string; cwd: string },
	toolName = "read",
	input: unknown = { path: "x" },
) {
	const handler = pi.handlers.get("tool_call");
	if (!handler) throw new Error("no tool_call handler registered");
	return handler(
		{ toolName, toolCallId: "1", input },
		{
			cwd: ctx.cwd,
			model: ctx.provider ? { provider: ctx.provider, id: "m" } : undefined,
			signal: undefined,
		},
	);
}

function logged(): string[] {
	return readFileSync(log, "utf-8").trim().split("\n");
}

beforeEach(() => {
	home = mkdtempSync(path.join(tmpdir(), "account-guard-"));
	log = path.join(home, "calls.log");
	vi.stubEnv("HOME", home);
	vi.stubEnv("STUB_EXIT", "0");
	vi.stubEnv("STUB_STDERR", "");
});

afterEach(() => {
	vi.unstubAllEnvs();
});

describe("account-guard extension", () => {
	it("registers nothing when there is no config file", () => {
		const pi = load();
		expect(pi.handlers.size).toBe(0);
		expect(pi.flags).toEqual([]);
	});

	it("blocks every call with the parse error when the config does not parse", async () => {
		writeSettings("{ nope");
		const result = await call(load(), { cwd: "/tmp" });
		expect(result).toMatchObject({
			block: true,
			reason: expect.stringContaining("invalid config"),
		});
	});

	describe("with a config", () => {
		let stub: string;
		beforeEach(() => {
			stub = writeStub();
			writeSettings(
				JSON.stringify({
					command: stub,
					providers: { openai: "/policies/work.json", "openai-codex": "/policies/personal.json" },
					cwd: [{ path: "/work", policy: "/policies/work.json" }],
					default: "/policies/personal.json",
				}),
			);
		});

		it("allows on exit 0 and sends the policy and the event", async () => {
			expect(
				await call(load(), { provider: "anthropic", cwd: "/work/repo" }, "bash", { command: "ls" }),
			).toBeUndefined();
			const [argv, stdin] = logged();
			expect(argv).toBe("--policy /policies/work.json");
			expect(JSON.parse(stdin!)).toEqual({
				cwd: "/work/repo",
				tool_name: "bash",
				tool_input: { command: "ls" },
			});
		});

		it("follows a provider switch between calls", async () => {
			const pi = load();
			await call(pi, { provider: "openai", cwd: "/home/dev" });
			await call(pi, { provider: "openai-codex", cwd: "/home/dev" });
			await call(pi, { provider: "deepseek", cwd: "/home/dev" });
			const policies = logged().filter((line) => line.startsWith("--policy"));
			expect(policies).toEqual([
				"--policy /policies/work.json",
				"--policy /policies/personal.json",
				"--policy /policies/personal.json",
			]);
		});

		it("passes text sent to the interactive shell as the command", async () => {
			await call(load(), { cwd: "/tmp" }, "interactive_shell", {
				action: "send",
				shellId: "s1",
				text: "cat ~/work/secret",
				submit: true,
			});
			expect(JSON.parse(logged()[1]!).tool_input).toEqual({
				action: "send",
				shellId: "s1",
				text: "cat ~/work/secret",
				submit: true,
				command: "cat ~/work/secret",
			});
		});

		it("blocks on exit 2 with the command's stderr as the reason", async () => {
			vi.stubEnv("STUB_EXIT", "2");
			vi.stubEnv("STUB_STDERR", "Blocked: ~/work is off-limits");
			expect(await call(load(), { cwd: "/tmp" })).toEqual({
				block: true,
				reason: "Blocked: ~/work is off-limits",
			});
		});

		it("blocks on any other exit, naming the command and code", async () => {
			vi.stubEnv("STUB_EXIT", "1");
			vi.stubEnv("STUB_STDERR", "policy unreadable");
			expect(await call(load(), { cwd: "/tmp" })).toEqual({
				block: true,
				reason: `account-guard: ${stub} exited with code 1: policy unreadable`,
			});
		});
	});

	it("blocks when the command cannot be launched, naming the failure", async () => {
		const missing = path.join(home, "no-such-guard");
		writeSettings(JSON.stringify({ command: missing, default: "/policies/personal.json" }));
		const result = await call(load(), { cwd: "/tmp" });
		expect(result).toMatchObject({ block: true });
		expect((result as { reason: string }).reason).toMatch(
			new RegExp(`could not run ${missing}: .*ENOENT`),
		);
	});
});
