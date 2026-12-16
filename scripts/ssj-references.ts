import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const SSJ = fileURLToPath(new URL("../skillbox/ssj", import.meta.url));
export const SHARED = join(SSJ, "shared");

/**
 * The shared principles and playbooks each role installs under its own `references/`.
 * An entry ending in `/` takes every file below it; index fragments are inlined, never stubbed.
 */
export const ROLE_REFERENCES = {
	ssj: ["principles/", "playbooks/"],
	"ssj-coordinator": [
		"principles/LICENSE.md",
		"principles/coordinator/",
		"principles/shared/",
		"playbooks/bug-fix.md",
		"playbooks/feature.md",
		"playbooks/investigation.md",
		"playbooks/prototype.md",
		"playbooks/refactoring.md",
	],
	"ssj-worker": [
		"principles/LICENSE.md",
		"principles/shared/",
		"playbooks/investigation.md",
		"playbooks/prototype.md",
	],
} as const;

export type Role = keyof typeof ROLE_REFERENCES;

/** Paths below `shared/` that `role` installs under `references/`. */
export function referencesOf(role: Role): string[] {
	const wanted: readonly string[] = ROLE_REFERENCES[role];
	return ["principles", "playbooks"]
		.flatMap((folder) =>
			readdirSync(join(SHARED, folder), { recursive: true, encoding: "utf8" }).map((file) =>
				join(folder, file),
			),
		)
		.filter((path) => path.endsWith(".md") && !path.endsWith("index.md"))
		.filter((path) =>
			wanted.some((entry) => (entry.endsWith("/") ? path.startsWith(entry) : path === entry)),
		)
		.sort();
}

/** Every stub, keyed by its path below `skillbox/ssj/`: one include line pointing back at the shared source. */
export function expectedStubs(): Map<string, string> {
	const stubs = new Map<string, string>();
	for (const role of Object.keys(ROLE_REFERENCES) as Role[]) {
		for (const path of referencesOf(role)) {
			const stub = join(role, "references", path);
			stubs.set(stub, `{{include ${relative(dirname(join(SSJ, stub)), join(SHARED, path))}}}\n`);
		}
	}
	return stubs;
}

/** Rewrites every role's `references/` to match the table above. Safe to rerun. */
function main(): void {
	for (const role of Object.keys(ROLE_REFERENCES)) {
		rmSync(join(SSJ, role, "references"), { recursive: true, force: true });
	}
	for (const [stub, content] of expectedStubs()) {
		mkdirSync(dirname(join(SSJ, stub)), { recursive: true });
		writeFileSync(join(SSJ, stub), content);
	}
}

if (import.meta.main) {
	main();
}
