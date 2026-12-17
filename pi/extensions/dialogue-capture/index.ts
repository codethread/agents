import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";
import { z } from "zod";
import { showDebugMessage } from "../components/debug-message/index.js";

const DEBUG_FLAG = "debug-dialogue-capture";

const botlakeRecord = z.object({
	v: z.literal(1),
	botlake: z.object({
		managed: z.boolean(),
		run_id: z.string().nullable(),
		mode: z.string().nullable(),
		source: z.string().nullable(),
		transcript_path: z.string().nullable(),
	}),
	event: z.enum(["session_start", "prompt", "reply", "file", "session_end"]),
	text: z.string().optional(),
	tool: z.string().optional(),
	file_path: z.string().nullish(),
	reason: z.string().nullish(),
});

export default function dialogueDiagnostics(pi: ExtensionAPI) {
	pi.registerFlag(DEBUG_FLAG, {
		description: "Print the Botlake dialogue log path and events, then exit",
		type: "boolean",
		default: false,
	});

	pi.on("session_start", (_event, ctx) => {
		if (pi.getFlag(DEBUG_FLAG) !== true) return;
		try {
			process.stdout.write(`${sessionReport(ctx)}\n`);
			process.exit(0);
		} catch (error) {
			process.stderr.write(`[dialogue-capture] ${String(error)}\n`);
			process.exit(1);
		}
	});

	pi.registerCommand(DEBUG_FLAG, {
		description: "Show the current session's Botlake dialogue log in a debug panel",
		handler: async (_args, ctx) => {
			try {
				const content = sessionReport(ctx);
				if (ctx.hasUI) {
					await showDebugMessage(ctx, {
						headingText: "Dialogue Capture",
						subheadingText: "Botlake dialogue log for this session",
						markdownBody: content,
						sendMarkdownToAgent: async (markdownBody) => {
							await pi.sendUserMessage(markdownBody);
						},
					});
					return;
				}
				process.stdout.write(`${content}\n`);
			} catch (error) {
				const message = error instanceof Error ? error.message : String(error);
				if (ctx.hasUI) ctx.ui.notify(`[dialogue-capture] ${message}`, "error");
				else process.stderr.write(`[dialogue-capture] ${message}\n`);
			}
		},
	});
}

function sessionReport(ctx: Pick<ExtensionContext, "sessionManager">): string {
	const configured = process.env.XDG_STATE_HOME;
	const stateHome = configured?.trim() ? configured : join(homedir(), ".local", "state");
	if (!isAbsolute(stateHome)) throw new Error("XDG_STATE_HOME must be an absolute path");
	const logPath = join(stateHome, "pi-dialogue", `${ctx.sessionManager.getSessionId()}.jsonl`);
	const records = existsSync(logPath)
		? readFileSync(logPath, "utf8")
				.split("\n")
				.filter(Boolean)
				.flatMap((line) => {
					const result = botlakeRecord.safeParse(JSON.parse(line));
					return result.success ? [result.data] : [];
				})
		: [];

	const counts = new Map<string, number>();
	for (const record of records) counts.set(record.event, (counts.get(record.event) ?? 0) + 1);
	const countLine =
		[...counts.entries()].map(([event, count]) => `${event}: ${count}`).join(", ") || "none";
	const tail = records.slice(-10).map((record) => {
		const value = record.text ?? record.file_path ?? record.reason ?? "";
		const preview = value.length > 100 ? `${value.slice(0, 100)}…` : value;
		return `- \`${record.event}\`${record.tool ? ` (${record.tool})` : ""} ${preview}`;
	});
	return [
		`**Log:** \`${logPath}\``,
		`**Events:** ${countLine}`,
		...(tail.length ? ["", "**Recent records:**", ...tail] : []),
	].join("\n");
}
