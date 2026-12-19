import { spawn } from "node:child_process";

/** The PreToolUse-shaped event `account-guard` reads on stdin. */
export interface GuardEvent {
	cwd: string;
	tool_name: string;
	tool_input: unknown;
}

export type Verdict = { allow: true } | { allow: false; reason: string };

/**
 * Builds the event for one Pi tool call. Text sent to the interactive shell runs as a
 * command, so it is passed as `command`, the key the guard scans for commands.
 */
export function buildEvent(toolName: string, input: unknown, cwd: string): GuardEvent {
	if (toolName === "interactive_shell" && isRecord(input) && input.action === "send") {
		return { cwd, tool_name: toolName, tool_input: { ...input, command: input.text ?? "" } };
	}
	return { cwd, tool_name: toolName, tool_input: input };
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Runs `command --policy POLICY` with the event on stdin. Exit 0 allows; exit 2 blocks with
 * the command's stderr; a failed launch or any other exit blocks with a reason naming it.
 */
export function runGuard(
	command: string,
	policy: string,
	event: GuardEvent,
	signal?: AbortSignal,
): Promise<Verdict> {
	return new Promise((resolve) => {
		let stderr = "";
		let settled = false;
		const settle = (verdict: Verdict) => {
			if (settled) return;
			settled = true;
			resolve(verdict);
		};

		const child = spawn(command, ["--policy", policy], {
			stdio: ["pipe", "ignore", "pipe"],
			...(signal ? { signal } : {}),
		});
		child.stderr.setEncoding("utf-8");
		child.stderr.on("data", (chunk: string) => {
			stderr += chunk;
		});
		child.on("error", (error) => {
			settle({
				allow: false,
				reason: `account-guard: could not run ${command}: ${error.message}`,
			});
		});
		child.on("close", (code, exitSignal) => {
			const detail = stderr.trim();
			if (code === 0) return settle({ allow: true });
			if (code === 2) {
				return settle({
					allow: false,
					reason: detail || `account-guard: ${command} denied the call without a reason`,
				});
			}
			const how = code === null ? `was killed by ${exitSignal}` : `exited with code ${code}`;
			settle({
				allow: false,
				reason: `account-guard: ${command} ${how}${detail ? `: ${detail}` : ""}`,
			});
		});
		// A guard that exits without reading stdin must not crash Pi with EPIPE.
		child.stdin.on("error", () => {});
		child.stdin.end(JSON.stringify(event));
	});
}
