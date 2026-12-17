import type { ExtensionRunner, SessionManager } from "@earendil-works/pi-coding-agent";
import { createTestSession, says, type TestSession, when } from "@gaodes/pi-test-harness";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import dialogueDiagnostics from "./index.js";

let stateDir: string | undefined;
let session: TestSession | undefined;

afterEach(() => {
	session?.dispose();
	session = undefined;
	vi.restoreAllMocks();
	vi.unstubAllEnvs();
	if (stateDir) rmSync(stateDir, { recursive: true, force: true });
	stateDir = undefined;
});

it("reports only Botlake v1 records without changing the log on a host without the marker", async () => {
	stateDir = mkdtempSync(join(tmpdir(), "pi-dialogue-diagnostics-"));
	vi.stubEnv("XDG_STATE_HOME", stateDir);
	session = await createTestSession({ extensionFactories: [dialogueDiagnostics] });
	const runner: ExtensionRunner = session.session.extensionRunner;
	const manager: SessionManager = session.session.sessionManager;
	const sessionId = manager.getSessionId();
	const logDir = join(stateDir, "pi-dialogue");
	const logPath = join(logDir, `${sessionId}.jsonl`);
	const record = {
		v: 1,
		event: "prompt",
		ts: "2026-12-17T10:00:00.000Z",
		session_id: sessionId,
		prompt_id: "prompt-1",
		cwd: session.cwd,
		model: null,
		thinking_level: null,
		text: "Legacy capture",
	};
	const botlake = {
		managed: false,
		run_id: null,
		mode: "interactive",
		source: "interactive",
		transcript_path: null,
	};
	const fixture = [
		record,
		{ ...record, botlake, text: "Botlake capture" },
		{ ...record, botlake, v: 2, text: "Unsupported version" },
	]
		.map((entry) => `${JSON.stringify(entry)}\n`)
		.join("");
	mkdirSync(logDir);
	writeFileSync(logPath, fixture);

	await session.run(when("Uncaptured prompt", [says("Uncaptured reply")]));
	runner.setUIContext(undefined, "print");
	const stdout = vi.spyOn(process.stdout, "write").mockReturnValue(true);
	const command = runner.getCommand("debug-dialogue-capture");
	expect(command).toBeDefined();
	await command!.handler("", runner.createCommandContext());
	await runner.emit({ type: "session_shutdown", reason: "quit" });

	expect(readFileSync(logPath, "utf8")).toBe(fixture);
	expect(stdout).toHaveBeenCalledWith(
		`**Log:** \`${logPath}\`\n**Events:** prompt: 1\n\n**Recent records:**\n- \`prompt\` Botlake capture\n`,
	);
});
