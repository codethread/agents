import { afterEach, describe, expect, it, vi } from "vitest";
import { calls, createTestSession, says, type TestSession, when } from "@gaodes/pi-test-harness";
import type { ExtensionContext } from "@earendil-works/pi-coding-agent";
import tldrExtension from "./index.js";
const TLDR_MODEL = {
	provider: "openai",
	id: "gpt-5.4-nano",
	reasoning: true,
} as const;

let t: TestSession | undefined;
const completeSpy = vi.fn();

afterEach(() => {
	t?.dispose();
	t = undefined;
	vi.clearAllMocks();
	vi.restoreAllMocks();
});

async function createTldrSession(options?: {
	mode?: ExtensionContext["mode"] | "sdk";
	availableModels?: Array<{ provider: string; id: string; reasoning?: boolean }>;
	authResult?: { ok: boolean; apiKey?: string; headers?: Record<string, string>; error?: string };
	mockTools?: Record<string, string | ((params: Record<string, unknown>) => string)>;
}): Promise<TestSession> {
	t = await createTestSession({
		extensionFactories: [tldrExtension],
		mockTools: options?.mockTools,
	});

	const mode = options?.mode ?? "tui";
	if (mode !== "sdk") await t.session.bindExtensions({ mode });

	const agent = (t.session as any).agent;
	if (typeof agent.setTools !== "function") {
		agent.setTools = (tools: unknown[]) => {
			agent.state.tools = tools;
		};
	}

	const sessionManager = (t.session as any).sessionManager;
	if (typeof sessionManager.buildSessionProjection !== "function") {
		sessionManager.buildSessionProjection = () => ({
			messages: sessionManager
				.getBranch()
				.filter((entry: any) => entry.type === "message")
				.map((entry: any) => entry.message),
		});
	}

	const modelRuntime = t.session.modelRuntime;
	vi.spyOn(modelRuntime, "getAvailableSnapshot").mockReturnValue(
		(options?.availableModels ?? [TLDR_MODEL]) as ReturnType<
			typeof modelRuntime.getAvailableSnapshot
		>,
	);
	vi.spyOn(modelRuntime, "complete").mockImplementation(completeSpy);

	return t;
}

function getNotifyMessages(session: TestSession): string[] {
	return session.events.uiCallsFor("notify").map((call) => String(call.args[0]));
}

describe("tldr extension harness integration", () => {
	it.each(["sdk", "print", "json", "rpc"] as const)(
		"skips /tldr and --debug-tldr outside the TUI (%s)",
		async (mode) => {
			const session = await createTldrSession({ mode });
			await session.run(when("Hello", [says("Hi there.")]));
			const getModels = vi.spyOn(session.session.modelRuntime, "getAvailableSnapshot");
			const exit = vi.spyOn(process, "exit").mockImplementation(() => {
				throw new Error("Unexpected process exit");
			});

			await session.session.prompt("/tldr");
			session.session.extensionRunner.setFlagValue("debug-tldr", true);
			await session.session.bindExtensions({});

			expect(getModels).not.toHaveBeenCalled();
			expect(completeSpy).not.toHaveBeenCalled();
			expect(exit).not.toHaveBeenCalled();
		},
	);

	it("summarizes the current session via /tldr without adding the summary back into agent context", async () => {
		completeSpy.mockResolvedValue({
			role: "assistant",
			content: [
				{
					type: "text",
					text: [
						"## Goal",
						"Catch up on the session.",
						"## Status",
						"Mapped the repo and identified the next testing task.",
						"## Important context",
						"Tool chatter should stay out of the summary transcript.",
						"## Next",
						"Add the first integration tests.",
					].join("\n"),
				},
			],
			stopReason: "stop",
		} as any);
		const session = await createTldrSession({
			mockTools: {
				bash: "README.md\nsrc\n",
			},
		});

		await session.run(
			when("Inspect the repo", [
				calls("bash", { command: "ls" }),
				says("I found README.md and src."),
			]),
			when("What should we do next?", [says("We should add integration coverage for TL;DR.")]),
		);

		const messageCountBefore = session.events.messages.length;
		const branchLengthBefore = (session.session as any).sessionManager.getBranch().length;

		await (session.session as any).prompt("/tldr");

		expect(completeSpy).toHaveBeenCalledTimes(1);
		const [model, request, options] = completeSpy.mock.calls[0] as unknown as [
			{ provider: string; id: string },
			{ messages: Array<{ content: Array<{ text?: string }> }> },
			{ apiKey?: string; reasoningEffort?: string },
		];
		expect(model).toMatchObject({ provider: "openai", id: "gpt-5.4-nano" });
		expect(options).toMatchObject({ apiKey: "test-key", reasoningEffort: "low" });

		const promptText = request.messages[0]?.content[0]?.text ?? "";
		expect(promptText).toContain("# User\n\nInspect the repo");
		expect(promptText).toContain("# Assistant\n\nI found README.md and src.");
		expect(promptText).toContain("# User\n\nWhat should we do next?");
		expect(promptText).toContain("# Assistant\n\nWe should add integration coverage for TL;DR.");
		expect(promptText).not.toContain("README.md\nsrc");
		expect(promptText).not.toContain('"command":"ls"');

		expect(getNotifyMessages(session)).toEqual([
			"Generating TL;DR...",
			"TL;DR: extracted session transcript",
			"TL;DR: using openai/gpt-5.4-nano:low",
			"TL;DR ready",
		]);
		expect(session.events.messages).toHaveLength(messageCountBefore);
		expect((session.session as any).sessionManager.getBranch()).toHaveLength(branchLengthBefore);
	});

	it("uses replacement content from the canonical session projection", async () => {
		completeSpy.mockResolvedValue({
			role: "assistant",
			content: [{ type: "text", text: "summary" }],
			stopReason: "stop",
		} as any);
		const session = await createTldrSession();
		await session.run(when("Original request", [says("Original answer")]));

		(session.session as any).sessionManager.buildSessionProjection = () => ({
			messages: [
				{ role: "user", content: [{ type: "text", text: "Original request" }] },
				{ role: "assistant", content: [{ type: "text", text: "Corrected answer" }] },
			],
		});

		await (session.session as any).prompt("/tldr");

		const promptText = completeSpy.mock.calls[0][1].messages[0].content[0].text;
		expect(promptText).toContain("# Assistant\n\nCorrected answer");
		expect(promptText).not.toContain("Original answer");
	});

	it("excludes content omitted from the canonical session projection", async () => {
		completeSpy.mockResolvedValue({
			role: "assistant",
			content: [{ type: "text", text: "summary" }],
			stopReason: "stop",
		} as any);
		const session = await createTldrSession();
		await session.run(when("Private request", [says("Visible answer")]));

		(session.session as any).sessionManager.buildSessionProjection = () => ({
			messages: [{ role: "assistant", content: [{ type: "text", text: "Visible answer" }] }],
		});

		await (session.session as any).prompt("/tldr");

		const promptText = completeSpy.mock.calls[0][1].messages[0].content[0].text;
		expect(promptText).not.toContain("Private request");
		expect(promptText).toContain("# Assistant\n\nVisible answer");
	});

	it("warns and skips when no preferred summary model is available", async () => {
		completeSpy.mockResolvedValue({
			role: "assistant",
			content: [{ type: "text", text: "unused" }],
			stopReason: "stop",
		} as any);
		const session = await createTldrSession({ availableModels: [] });

		await session.run(when("Hello", [says("Hi there.")]));

		const messageCountBefore = session.events.messages.length;
		const branchLengthBefore = (session.session as any).sessionManager.getBranch().length;

		await (session.session as any).prompt("/tldr");

		expect(completeSpy).not.toHaveBeenCalled();
		expect(getNotifyMessages(session)).toEqual([
			"Generating TL;DR...",
			"TL;DR: extracted session transcript",
			"TL;DR: no configured summary model available; skipping",
		]);
		expect(session.events.messages).toHaveLength(messageCountBefore);
		expect((session.session as any).sessionManager.getBranch()).toHaveLength(branchLengthBefore);
	});
});
