# agents

An installable toolkit for Pi, Codex, and Claude Code. It ships Skillbox bundles, Pi extensions and themes, a hooks-only harness plugin, and a Claude Code mermaid mod.

## What is included

| Path                     | Consumer feature                                                           |
| ------------------------ | -------------------------------------------------------------------------- |
| `pi/extensions/`         | Pi tools, messaging, prompt, CLI, and UI extensions                        |
| `pi/themes/`             | Rose Pine themes for Pi                                                    |
| `skillbox/`              | Repository-local skill bundles, including user-invoked workflow commands   |
| `plugins/harness/`       | Claude Code and Codex dialogue-capture hooks and Claude window-title hooks |
| `plugins/mermaid-kitty/` | Claude Code mod drawing mermaid blocks as inline images (kitty graphics)   |
| `.pi/`                   | Project-local configuration used only while developing this repository     |

## Install the Pi package

Use Pi 1.5.0 or newer, matching the SDK version used for development and testing.

From a local checkout:

```bash
bun install
pi install /absolute/path/to/agents
```

Or install from GitHub:

```bash
pi install git:github.com/codethread/agents
```

Pi reads the package resources declared in `package.json#pi`, including the source bundles under `skillbox/`. Do not also install those same bundles into a Pi workspace unless you disable the package's skills there to avoid duplicate discovery.

The package includes:

- a package-owned, tool-aware system prompt with global/project `agent.njk` rules;
- project structure and dialogue-capture context;
- built-in tool replacements;
- explicitly authorized [self-termination](pi/extensions/tools/self-terminate/README.md), with graceful Pi shutdown and optional Rex tab cleanup;
- prompt history, status, and other optional UI extensions;
- provider and project-rule helpers;
- session-only MCP servers from JSON or files with `--mcp-config <json|file>`.

## Rosé Pine themes

The package includes the custom Dawn and Moon palettes. Use Pi's native automatic
selection by setting this in `~/.pi/agent/settings.json` or `.pi/settings.json`:

```json
{
	"theme": "rose-pine-dawn/rose-pine-moon"
}
```

The light theme comes first. Pi switches palettes when the terminal reports an
appearance change; the shared `color-theme` sentinel is no longer used. This
checkout selects the pair in its project settings, without changing global settings.

## Install project skills with Skillbox

Run from a consuming project:

```bash
bunx @codethread/skillbox@0.7.0 add skillbox codethread/agents agents \
  --bundle dev --bundle coding --bundle discussion --bundle projects --bundle writing --bundle harness
```

For an unpublished local checkout, use its repository root instead:

```bash
bunx @codethread/skillbox@0.7.0 add skillbox /absolute/path/to/agents agents \
  --bundle dev --bundle coding --bundle discussion --bundle projects --bundle writing --bundle harness
```

| Bundle       | Contents                                                                                |
| ------------ | --------------------------------------------------------------------------------------- |
| `dev`        | TypeScript                                                                              |
| `coding`     | Git workflows, robustness, worktree cleanup, and code cleanup                           |
| `discussion` | Design vocabulary, domain modeling, plan interviews, and rich responses                 |
| `writing`    | Agent-context audits, agent-facing CLI design, Mermaid, and agent instruction authoring |
| `harness`    | Browser automation, session introspection, benchmarks, and tmux workflows               |
| `projects`   | GitHub project guidance and repository documentation conventions                        |
| `ssj`        | Orchestrator, coordinator and worker skills with shared playbooks and principles        |

The `discussion` bundle imports design and interview guidance from [mattpocock/skills](https://github.com/mattpocock/skills); `writing` imports agent instruction authoring from the same source. Skillbox records exact upstream revisions in this repository's lockfile.

The destination id `agents` combines the selected upstream bundles and is added to the consuming project's `install` list. Skillbox copies skills and their supporting files into `.agents/skills/` and links `.claude/skills` to it. Commit `skillbox/config.json` and `skillbox/lock.json` in the consuming project; restore with `bunx @codethread/skillbox@0.7.0 sync --frozen`. Git sources remain pinned until an explicit reviewed update. It rejects existing unmanaged skill directories rather than overwriting them. Keep source changes in this repository's bundles, not in generated client copies.

Former slash commands are user-invoked skills: Claude Code uses `/<name>`, Pi uses `/skill:<name>`, and Codex uses `$<name>`. In Pi, trust/approve the consuming project to enable project-local skill discovery. Related commands use domain-first names so they group together in skill pickers, such as `git-{commit,worktree-cleanup}`. `agent-session-introspection` covers Claude Code, Codex and Pi sessions in one skill, with a reference per harness. Use `declutter` for session cleanup, including harvesting durable outcomes before removing completed plan/task artifacts.

## SSJ roles

Import the whole `ssj` bundle with Skillbox `0.7.0` or later, which expands the Markdown includes in role references. All three roles disable automatic invocation. Start as Orchestrator with `/ssj` in Claude Code, `/skill:ssj` in Pi or `$ssj` in Codex. The briefs point delegates directly at their installed `ssj-coordinator` or `ssj-worker` entry. Each role is self-contained: its entry inlines the principle and playbook indexes and the brief templates it uses, and its own `references/` holds the principles and playbooks they link to. Both leads receive the same delegation guidance inline.

For the include graph and preview commands, see [SSJ maintenance](skillbox/ssj/shared/maintainer.md).

## Harness hooks

Skillbox distributes skill files, not hooks. The existing `harness` plugin remains for Claude Code and Codex; all skills-only plugins have been removed from the marketplaces. Retire the old coding, writing, and repo-opinions plugin installations in your harness when adopting the bundles. Update the harness plugin to its hooks-only version rather than removing it if you still want dialogue capture or window titles.

For Codex, add this checkout as a local marketplace and enable its `harness` plugin through Codex's plugin interface:

```bash
codex plugin marketplace add /absolute/path/to/agents
```

The Claude marketplace also exposes the `mermaid-kitty` mod. See the [hook reference](plugins/harness/README.md) for behavior and log schema. Codex does not directly run Pi extensions.

## Development

This checkout pins Skillbox `0.7.0`. Its `skillbox/config.json` installs `coding`, `dev`, `discussion`, `harness`, `projects`, `ssj`, and `writing`, combining native bundles with pinned upstream contributions. The version 2 `skillbox/lock.json` records bundle provenance and managed installations. Restore them with `bun run --no-install skillbox sync --frozen`; edit the source bundles rather than installed copies. Generated `.agents/skills/` copies and the `.claude/skills` symlink are ignored by Git; quality checks exclude the installed copies. The symlink points to `.agents/skills/`. Any separate root `skills-lock.json` belongs to other tooling and is not managed by Skillbox.

Bootstrap and pre-commit use `sync --frozen`: they refuse missing or stale locks instead of refreshing them. When authoring changes under `skillbox/`, format your changes first and temporarily move `skillbox/.local/config.json` aside if you use a personal config. Run `bun run --no-install skillbox sync` explicitly to refresh the shared lock, then review and stage `skillbox/lock.json` with the inputs. Stage or set aside any remaining edits under `skillbox/` before committing. Prettier ignores the Skillbox lockfile.

Keep skill frontmatter descriptions as single-line quoted YAML strings for Claude compatibility.

Install mise, trust this repository's configuration with `mise trust`, then run `mise run` from the repository root. Bootstrap installs dependencies from `bun.lock`, generates Skillbox copies, and installs local Git hooks. Node remains the runtime for Pi tooling and Vitest.

Run the complete check with `bun run check`; it lints, typechecks the Pi extensions, project scripts, and TypeScript in the skill bundles, runs tests, formats, then verifies changelog sync. Individual commands are `bun run lint`, `bun run typecheck`, `bun run test`, and `bun run format`. Use `bun run changelog` to query the recorded root-package history, `bun run changelog:generate` to regenerate `CHANGELOG.md`, and `bun run changelog:check` to verify it. The root package history starts at version 0.1.0; no earlier release notes are recorded.

`bun run test` uses Vitest, not Bun's test runner. Vitest includes unit, snapshot, and Pi runtime integration tests backed by a patched `@gaodes/pi-test-harness`. The patch updates harness 1.0.3 for `pi-ai/compat`, `session.modelRuntime` authentication, and `agent.streamFunction` playbook injection. Integration tests resolve Pi SDK 1.5.0. Remove the patch when the upstream harness supports these APIs.

Pi host modules are wildcard peer dependencies, not runtime dependencies of the extension package. Pinned development copies support local typechecking and tests; Pi supplies the running extensions' SDK modules through its loader.

Running Pi from this checkout loads the package through `.pi/settings.json`. The bundled [`pi-internals`](pi/extensions/tools/pi-internals/README.md) tool reports Pi runtime, source, settings, and enabled extension paths on demand.

Changing prompt-layer context or switching models/providers can reduce provider prompt-cache reuse. Keep dynamic injected context bounded and stable when cache reuse matters.
