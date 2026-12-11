import { expect, test } from "claude-code/testing";

const site = (source: string, viewport = { columns: 100, rows: 40 }) =>
	({
		plugin: "mermaid-kitty",
		component: "CodeBlock",
		surface: "terminal",
		requestId: "fence-1",
		viewport,
		props: { language: "mermaid", source, isClosed: true },
	}) as const;

const ran = (stdout: string, exitCode = 0) => ({
	value: { exitCode, stdout, stderr: "", isStdoutTruncated: false, isStderrTruncated: false },
});

test("a rendered PNG draws as an Image keeping its aspect ratio", async ($, on) => {
	on("process.run", (_, e) => {
		expect(e.argv[0]).toBe("sh");
		expect(e.init?.stdin).toBe("graph LR\nA-->B");
		return ran("1104 128\n");
	});
	const ui = await $.ui.mount(site("graph LR\nA-->B"));
	const img = await ui.find({ type: "Image" });
	expect(img?.props).toMatchObject({ columns: 69, rows: 4, source: { format: "png" } });
	await ui.unmount();
});

test("a very tall diagram is fitted to the viewport height", async ($, on) => {
	on("process.run", () => ran("336 2240\n"));
	const ui = await $.ui.mount(site("graph TD\nA-->B"));
	expect((await ui.find({ type: "Image" }))?.props).toMatchObject({ rows: 36, columns: 11 });
	await ui.unmount();
});

test("a very wide diagram is capped to the viewport width", async ($, on) => {
	on("process.run", () => ran("4560 128\n"));
	const ui = await $.ui.mount(site("graph LR\nA-->B"));
	expect((await ui.find({ type: "Image" }))?.props).toMatchObject({ columns: 98, rows: 2 });
	await ui.unmount();
});

test("a render failure falls back to the source", async ($, on) => {
	on("ui.render", ($, e) => {
		const { Text } = $.ui.resolve(e);
		return <Text>engine source</Text>;
	});
	on("process.run", () => ran("", 1));
	const ui = await $.ui.mount(site("nonsense"));
	expect((await ui.find({ type: "Text" }))?.text).toBe("engine source");
	await ui.unmount();
});

test("a missing browser warns once with the install command and falls back", async ($, on) => {
	const toasts: string[] = [];
	on("ui.toast", (_, e, next) => (toasts.push(e.text), next(e)));
	on("ui.render", ($, e) => {
		const { Text } = $.ui.resolve(e);
		return <Text>engine source</Text>;
	});
	on("process.run", () => ran("", 3));
	for (const source of ["graph LR\nA-->B", "graph TD\nA-->B"]) {
		const ui = await $.ui.mount(site(source));
		expect((await ui.find({ type: "Text" }))?.text).toBe("engine source");
		await ui.unmount();
	}
	expect(toasts).toHaveLength(1);
	expect(toasts[0]).toContain("bunx puppeteer browsers install chrome-headless-shell");
});
