import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const SSJ = fileURLToPath(new URL("../skillbox/ssj", import.meta.url));
const SKILL = join(SSJ, "ssj-mode");
const PRINCIPLES = join(SKILL, "principles");
const MAINTAINER = join(SKILL, "maintainer.md");

it("resolves every relative link, anchor and template path in the ssj skills", () => {
	const broken = markdownFiles(SSJ).flatMap((file) =>
		references(file)
			.filter(
				({ path, anchor }) => !existsSync(path) || (anchor && !anchors(path).includes(anchor)),
			)
			.map(({ text }) => `${relative(SSJ, file)} -> ${text}`),
	);

	expect(broken).toEqual([]);
});

it("keeps the maintainer diagram of direct principle references in sync", () => {
	const actual = markdownFiles(SKILL)
		.filter((file) => file !== MAINTAINER && !file.endsWith("/index.md"))
		.flatMap((file) =>
			references(file)
				.filter(({ path }) => path.startsWith(`${PRINCIPLES}/`) && !path.endsWith("/index.md"))
				.map(({ path }) => `${relative(SKILL, file)} -> ${relative(SKILL, path)}`),
		);

	expect(diagramEdges("Direct references to principles")).toEqual([...new Set(actual)].sort());
});

// ---------------------------------------------------------------------------

interface Reference {
	/** The reference as written in the file. */
	text: string;
	/** Absolute path it resolves to. */
	path: string;
	/** Heading anchor, or an empty string when there is none. */
	anchor: string;
}

function markdownFiles(directory: string): string[] {
	return readdirSync(directory, { recursive: true, encoding: "utf8" })
		.filter((file) => file.endsWith(".md"))
		.map((file) => join(directory, file));
}

/** Relative Markdown links, plus the backticked `../` paths that templates ask a lead to expand. */
function references(file: string): Reference[] {
	const source = readFileSync(file, "utf8");
	const links = [...source.matchAll(/\]\(([^)\s]+)\)/g)].map(([, target = ""]) => target);
	const templatePaths = [...source.matchAll(/`(\.\.\/[^`\s]+)`/g)].map(([, target = ""]) => target);

	return [...links, ...templatePaths]
		.filter((target) => !/^[a-z]+:/.test(target))
		.map((text) => {
			const [path = "", anchor = ""] = text.split("#");
			return { text, path: path ? resolve(dirname(file), path) : file, anchor };
		});
}

/** GitHub-style anchors for each heading in a file. */
function anchors(file: string): string[] {
	return [...readFileSync(file, "utf8").matchAll(/^#+ (.+)$/gm)].map(([, heading = ""]) =>
		heading
			.toLowerCase()
			.replace(/[^\w\- ]/g, "")
			.trim()
			.replaceAll(" ", "-"),
	);
}

/** Edges of the Mermaid diagram under a maintainer heading, with nodes expanded to skill paths. */
function diagramEdges(heading: string): string[] {
	const section = readFileSync(MAINTAINER, "utf8").split(`## ${heading}\n`)[1] ?? "";
	const diagram = /```mermaid\n([\s\S]*?)```/.exec(section)?.[1] ?? "";
	const labels = new Map<string, string>();
	const edges: string[] = [];
	let folder = "";

	for (const line of diagram.split("\n")) {
		const group = /^\s*subgraph \w+\["(.+)"\]$/.exec(line)?.[1];
		const [, id, label] = /^\s*(\w+)\["(.+)"\]$/.exec(line) ?? [];
		const [, from, to] = /^\s*(\w+) --> (\w+)$/.exec(line) ?? [];

		// A group labelled as a folder prefixes its nodes; any other label is a caption.
		if (group) folder = group.endsWith("/") ? group : "";
		else if (id && label) labels.set(id, `${folder}${label}`);
		else if (from && to) edges.push(`${labels.get(from) ?? from} -> ${labels.get(to) ?? to}`);
	}

	return edges.sort();
}
