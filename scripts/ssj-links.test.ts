import { execFileSync } from "node:child_process";
import {
	cpSync,
	existsSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { expectedStubs, referencesOf, type Role, SHARED, SSJ } from "./ssj-references.ts";

const cli = fileURLToPath(
	new URL("../node_modules/@codethread/skillbox/bin/skillbox.mjs", import.meta.url),
);
const MAINTAINER = join(SHARED, "maintainer.md");

/** Each role's heading and the shared fragments its `SKILL.md` inlines. */
const ROLES: Record<Role, { title: string; inlines: string[] }> = {
	ssj: {
		title: "Orchestrator",
		inlines: [
			"delegation.md",
			"playbooks/lead-index.md",
			"playbooks/self-run-index.md",
			"principles/coordinator/index.md",
			"principles/orchestrator/index.md",
			"principles/shared/index.md",
			"templates/coordinator-brief.md",
			"templates/reply.md",
			"templates/task.md",
			"templates/worker-brief.md",
		],
	},
	"ssj-coordinator": {
		title: "Coordinator",
		inlines: [
			"delegation.md",
			"playbooks/lead-index.md",
			"playbooks/self-run-index.md",
			"principles/coordinator/index.md",
			"principles/shared/index.md",
			"templates/reply.md",
			"templates/task.md",
			"templates/worker-brief.md",
		],
	},
	"ssj-worker": {
		title: "Worker",
		inlines: ["playbooks/self-run-index.md", "principles/shared/index.md"],
	},
};

it("installs each role as a self-contained skill matching the role table", () => {
	const workspace = mkdtempSync(join(tmpdir(), "ssj-"));
	try {
		cpSync(SSJ, join(workspace, ".skillbox/ssj"), { recursive: true });
		writeFileSync(
			join(workspace, ".skillbox/config.json"),
			JSON.stringify({ sources: [], install: ["ssj"] }),
		);
		const run = (...args: string[]) =>
			JSON.parse(
				execFileSync(process.execPath, [cli, ...args], { cwd: workspace, encoding: "utf8" }),
			).data;
		run("sync");
		const installed = join(workspace, ".agents/skills");
		expect(
			readdirSync(installed)
				.filter((name) => name.startsWith("ssj") || name === "shared")
				.sort(),
		).toEqual(Object.keys(ROLES));

		for (const [name, { title, inlines }] of Object.entries(ROLES) as [
			Role,
			(typeof ROLES)[Role],
		][]) {
			const root = join(installed, name);
			const entry = readFileSync(join(root, "SKILL.md"), "utf8");
			expect(entry.split("\n---\n")[0]).toMatch(/^disable-model-invocation: true$/m);
			expect(readFileSync(join(root, "agents/openai.yaml"), "utf8")).toContain(
				"allow_implicit_invocation: false",
			);
			expect(entry.match(/^# .+$/gm)).toEqual([`# ${title}`]);
			expect(entry.match(/^## Delegation$/gm) ?? []).toHaveLength(name === "ssj-worker" ? 0 : 1);

			const included = run("files", "ssj", "--includes", `${name}/SKILL.md`, "--omitted");
			expect(included.files.map(({ path }: { path: string }) => path)).toEqual(
				inlines.map((path) => `shared/${path}`),
			);

			// Each reference installs as the body of its shared source.
			expect(
				markdownFiles(join(root, "references"))
					.map((file) => relative(join(root, "references"), file))
					.sort(),
			).toEqual(referencesOf(name));
			for (const path of referencesOf(name)) {
				expect(readFileSync(join(root, "references", path), "utf8")).toBe(body(join(SHARED, path)));
			}

			const files = markdownFiles(root);
			expect(
				files.filter((file) => /\{\{(?:include|link)\s/.test(readFileSync(file, "utf8"))),
			).toEqual([]);
			const broken = files.flatMap((file) =>
				links(file)
					.map(({ text, path, anchor }) => ({
						text,
						path: path ? resolve(dirname(file), path) : file,
						anchor,
					}))
					.filter(
						({ path, anchor }) =>
							!path.startsWith(`${root}/`) ||
							!existsSync(path) ||
							(anchor && !anchors(path).includes(anchor)),
					)
					.map(({ text }) => `${relative(installed, file)} -> ${text}`),
			);
			expect(broken).toEqual([]);

			// Brief templates name the sibling role a delegate loads.
			for (const [, sibling = ""] of entry.matchAll(/`(ssj[\w-]*)\/SKILL\.md`/g)) {
				expect(existsSync(join(installed, sibling, "SKILL.md")), sibling).toBe(true);
			}
		}
	} finally {
		rmSync(workspace, { recursive: true, force: true });
	}
});

it("keeps every role's reference stubs in step with the role table", () => {
	const actual = new Map(
		(Object.keys(ROLES) as Role[]).flatMap((role) =>
			markdownFiles(join(SSJ, role, "references")).map(
				(file) => [relative(SSJ, file), readFileSync(file, "utf8")] as const,
			),
		),
	);

	expect(actual, "run `bun scripts/ssj-references.ts` to regenerate").toEqual(expectedStubs());
});

it("keeps the maintainer diagram of direct principle references in sync", () => {
	const principles = join(SHARED, "principles");
	const actual = markdownFiles(SSJ)
		.filter((file) => file !== MAINTAINER && !file.endsWith("index.md"))
		.flatMap((file) =>
			links(file)
				.map(({ path }) => sourcePath(file, path))
				.filter((path) => path.startsWith(`${principles}/`) && !path.endsWith("index.md"))
				.map((path) => `${relative(SSJ, file)} -> ${relative(SSJ, path)}`),
		);

	expect(diagramEdges("Direct references to principles")).toEqual([...new Set(actual)].sort());
});

// ---------------------------------------------------------------------------

interface Link {
	/** The link as written in the file. */
	text: string;
	/** Path part, relative to the file; empty for an anchor in the same file. */
	path: string;
	/** Heading anchor, or an empty string when there is none. */
	anchor: string;
}

function markdownFiles(directory: string): string[] {
	if (!existsSync(directory)) return [];
	return readdirSync(directory, { recursive: true, encoding: "utf8" })
		.filter((file) => file.endsWith(".md"))
		.map((file) => join(directory, file));
}

/** Compare source references with the paths they install in the default mode. */
function relativeLinks(file: string): string {
	return readFileSync(file, "utf8").replace(/\{\{link ([^{}]+)\}\}/g, "$1");
}

/** A file's text after its frontmatter and leading blank lines, as an include inserts it. */
function body(file: string): string {
	return relativeLinks(file)
		.replace(/^---\n[\s\S]*?\n---\n/, "")
		.replace(/^(?:[ \t]*\r?\n)+/, "");
}

/** Relative Markdown links outside fenced code. */
function links(file: string): Link[] {
	const source = relativeLinks(file).replace(/^```[\s\S]*?^```$/gm, "");
	return [...source.matchAll(/\]\(([^)\s]+)\)/g)]
		.map(([, text = ""]) => text)
		.filter((text) => !/^[a-z]+:/.test(text))
		.map((text) => {
			const [path = "", anchor = ""] = text.split("#");
			return { text, path, anchor };
		});
}

/**
 * Where a source link points before installation. Role entries and the fragments they inline
 * link through the role's `references/`, which mirrors `shared/`; references link relative to themselves.
 */
function sourcePath(file: string, path: string): string {
	return path.startsWith("references/")
		? join(SHARED, path.slice("references/".length))
		: resolve(dirname(file), path);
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

/** Edges of the Mermaid diagram under a maintainer heading, with nodes expanded to bundle paths. */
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
