import type { Model } from "@earendil-works/pi-ai";
import { type ExtensionAPI, type ExtensionContext } from "@earendil-works/pi-coding-agent";
import { showDebugMessage } from "../../components/debug-message/index.js";
import {
	buildConversationTranscript,
	buildTldrPrompt,
	extractSummaryFromResponse,
	formatModelRef,
	pickTldrModel,
} from "./summary.js";

type TldrResult = {
	transcript: string;
	summary: string;
	model: Model<any>;
};

type SessionProjectionManager = ExtensionContext["sessionManager"] & {
	buildSessionProjection(): { messages: readonly unknown[] };
};

function getSessionMessages(ctx: ExtensionContext): readonly unknown[] {
	return (ctx.sessionManager as SessionProjectionManager).buildSessionProjection().messages;
}

function getErrorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

function formatDebugNotes(notes: readonly string[], maxItems = 3): string {
	if (notes.length === 0) return "";
	const head = notes.slice(0, maxItems).join(" | ");
	return notes.length > maxItems ? `${head} | ...(+${notes.length - maxItems} more)` : head;
}

async function summarizeTranscript(
	ctx: ExtensionContext,
	transcript: string,
): Promise<{ summary: string; model: Model<any> } | undefined> {
	const available = await ctx.modelRegistry.getAvailable();
	const preferred = pickTldrModel(available);
	if (!preferred) {
		ctx.ui.notify("TL;DR: no configured summary model available; skipping", "warning");
		return undefined;
	}
	const { model, thinkingLevel } = preferred;
	const thinkingSuffix = thinkingLevel ? `:${thinkingLevel}` : "";
	ctx.ui.notify(`TL;DR: using ${formatModelRef(model)}${thinkingSuffix}`);

	const auth = await ctx.modelRegistry.getApiKeyAndHeaders(model);
	if (!auth.ok || !auth.apiKey) {
		ctx.ui.notify(`TL;DR: auth unavailable for ${formatModelRef(model)}; skipping`, "warning");
		return undefined;
	}

	const response = await ctx.modelRegistry.complete(
		model,
		{
			messages: [
				{
					role: "user" as const,
					content: [{ type: "text" as const, text: buildTldrPrompt(transcript) }],
					timestamp: Date.now(),
				},
			],
		},
		{
			apiKey: auth.apiKey,
			headers: auth.headers,
			reasoningEffort:
				model.reasoning && thinkingLevel && thinkingLevel !== "off" ? thinkingLevel : undefined,
		},
	);

	const parsedSummary = extractSummaryFromResponse(response);
	if (!parsedSummary.summary) {
		const debugParts: string[] = [];
		if (parsedSummary.stopReason) debugParts.push(`stopReason=${parsedSummary.stopReason}`);
		if (parsedSummary.errorMessage) debugParts.push(`error=${parsedSummary.errorMessage}`);
		if (parsedSummary.debug.length > 0) {
			debugParts.push(`parse=${formatDebugNotes(parsedSummary.debug)}`);
		}
		const suffix = debugParts.length > 0 ? ` (${debugParts.join(" ; ")})` : "";
		ctx.ui.notify(`TL;DR: ${formatModelRef(model)} returned no summary text${suffix}`, "warning");
		return undefined;
	}

	if (parsedSummary.debug.length > 0) {
		ctx.ui.notify(
			`TL;DR: response parse notes: ${formatDebugNotes(parsedSummary.debug)}`,
			"warning",
		);
	}
	ctx.ui.notify("TL;DR ready");
	return { summary: parsedSummary.summary, model };
}

async function generateTldr(ctx: ExtensionContext): Promise<TldrResult | undefined> {
	const transcriptParseNotes: string[] = [];
	const transcript = buildConversationTranscript(getSessionMessages(ctx), {
		onDebug: (message) => transcriptParseNotes.push(message),
	});
	if (transcriptParseNotes.length > 0) {
		ctx.ui.notify(
			`TL;DR: transcript parse notes: ${formatDebugNotes(transcriptParseNotes)}`,
			"warning",
		);
	}
	if (!transcript) {
		throw new Error("No user/assistant text found in the current session.");
	}
	ctx.ui.notify("TL;DR: extracted session transcript");

	const summaryResult = await summarizeTranscript(ctx, transcript);
	if (!summaryResult) {
		return undefined;
	}

	return { transcript, summary: summaryResult.summary, model: summaryResult.model };
}

async function runDebugFlags(
	ctx: ExtensionContext,
	options: { printTranscript: boolean; printSummary: boolean },
) {
	try {
		const transcriptParseNotes: string[] = [];
		const transcript = buildConversationTranscript(getSessionMessages(ctx), {
			onDebug: (message) => transcriptParseNotes.push(message),
		});
		if (transcriptParseNotes.length > 0) {
			process.stderr.write(
				`TL;DR transcript parse notes: ${formatDebugNotes(transcriptParseNotes, 6)}\n`,
			);
		}
		if (!transcript) {
			throw new Error("No user/assistant text found in the current session.");
		}

		let summaryResult: { summary: string; model: Model<any> } | undefined;
		if (options.printSummary) {
			summaryResult = await summarizeTranscript(ctx, transcript);
		}

		if (options.printTranscript) {
			process.stdout.write(`# Transcript\n\n${transcript}\n`);
		}
		if (options.printTranscript && options.printSummary) {
			process.stdout.write("\n");
		}
		if (summaryResult) {
			process.stdout.write(
				`# TL;DR (${formatModelRef(summaryResult.model)})\n\n${summaryResult.summary}\n`,
			);
		}
		process.exit(0);
	} catch (error) {
		process.stderr.write(`${getErrorMessage(error)}\n`);
		process.exit(1);
	}
}

export default function tldrExtension(pi: ExtensionAPI) {
	pi.registerFlag("debug-tldr", {
		description: "Print the current session TL;DR and exit (interactive TUI only)",
		type: "boolean",
		default: false,
	});

	pi.registerFlag("debug-tldr-transcript", {
		description: "Print the extracted user/assistant transcript used by /tldr and exit",
		type: "boolean",
		default: false,
	});

	pi.registerCommand("tldr", {
		description: "Generate a user-only summary of the current session",
		handler: async (_args, ctx) => {
			if (ctx.mode !== "tui") return;
			await ctx.waitForIdle();
			ctx.ui.notify("Generating TL;DR...");

			try {
				const result = await generateTldr(ctx);
				if (!result) return;
				await showDebugMessage(ctx, {
					headingText: "TL;DR",
					subheadingText: `using ${formatModelRef(result.model)}`,
					markdownBody: result.summary,
					sendMarkdownToAgent: async (markdownBody) => {
						await pi.sendUserMessage(markdownBody);
					},
				});
			} catch (error) {
				ctx.ui.notify(getErrorMessage(error), "error");
			}
		},
	});

	pi.on("session_start", async (_event, ctx) => {
		const printSummary = ctx.mode === "tui" && pi.getFlag("debug-tldr") === true;
		const printTranscript = pi.getFlag("debug-tldr-transcript") === true;
		if (!printSummary && !printTranscript) return;

		await runDebugFlags(ctx, { printTranscript, printSummary });
	});
}
