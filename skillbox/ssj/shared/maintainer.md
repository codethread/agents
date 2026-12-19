---
skillbox:
  omit: true
---

# SSJ maintenance

Each role installs as one self-contained skill: its `SKILL.md` inlines the indexes and templates it uses, and its own `references/` holds the principles and playbooks those indexes link to. Agents read only their own role, so the installed copies may repeat each other; each source is written once.

Edit the role entries in `ssj/`, `ssj-coordinator/` and `ssj-worker/`, and everything they share in `shared/`. `shared/` has no `SKILL.md`, and every file in it sets `skillbox: { omit: true }`, so it never installs on its own.

## What each role reads

| Installed skill   | Role         | Inlined in `SKILL.md`                                                                                          | `references/`                                                                                    |
| ----------------- | ------------ | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `ssj`             | Orchestrator | Orchestrator, coordinator and shared principle indexes; both playbook indexes; delegation; all three templates | Every principle with `LICENSE.md`; every playbook                                                |
| `ssj-coordinator` | Coordinator  | Coordinator and shared principle indexes; both playbook indexes; delegation; task and worker-brief templates   | Coordinator and shared principles with `LICENSE.md`; every playbook except `multi-phase-plan.md` |
| `ssj-worker`      | Worker       | Shared principle index; self-run playbook index                                                                | Shared principles with `LICENSE.md`; `investigation.md` and `prototype.md`                       |

All three roles disable model invocation. See [SSJ roles](../../../README.md#ssj-roles) for the Orchestrator command in each harness. Leads put the installed role path in each delegate's brief.

`scripts/ssj-references.ts` holds the `references/` column. Each file under `references/` is a generated one-line `{{include}}` of its shared source, so it installs as a copy of that source. After adding, removing or moving a principle or playbook, or changing what a role reads, edit `ROLE_REFERENCES` there and regenerate the stubs; never edit them by hand:

```sh
bun scripts/ssj-references.ts
```

## Check a change

From the repository root, use the pinned CLI to inspect the include graph and render the roles before installing. `render` writes the tree sync would install to `skillbox/.render/ssj/`, so you can open each role and follow its links as a unit.

```sh
bun run --no-install skillbox files ssj --used-by shared/delegation.md
bun run --no-install skillbox files ssj --includes ssj-coordinator/SKILL.md --omitted
bun run --no-install skillbox render ssj
```

Includes resolve from their source file. For a file link, use `[guide]({{link ./guide.md}})`. Skillbox checks the path relative to the installed file containing the link. Keep heading anchors outside the directive.

- Role entries, and the `shared/` fragments they inline (indexes, delegation and templates), link through the role's own `references/`, for example `references/principles/shared/prove-it-works.md`, or to an anchor in the assembled role.
- Principles and playbooks link relative to themselves; `references/` mirrors `shared/`, so those links work in every role that installs both ends.
- No installed link leaves its role's directory. Templates name a sibling role as `ssj-worker/SKILL.md` for the lead to expand to an absolute path, not as a relative link.

Fragments carry no heading of their own; the role entry sets it, so the same fragment fits each role's outline. Templates are wrapped in a fenced block so a lead copies them whole.

`scripts/ssj-links.test.ts` syncs the bundle in a disposable workspace and checks each installed role against the table above: what its `SKILL.md` inlines, that each reference installs as its shared source, that no include or link directive survives, and that every link and anchor resolves inside the role. It also fails when the stubs drift from `ROLE_REFERENCES`.

## Direct references to principles

These files cite a principle by path, skipping its index. Check them when you rename, move or change the meaning of a principle. `scripts/ssj-links.test.ts` fails on broken links across the skill and when this diagram falls out of step; the other diagrams are kept up to date by hand.

```mermaid
flowchart LR
  subgraph citing["Cited from"]
    bug["shared/playbooks/bug-fix.md"]
    feature["shared/playbooks/feature.md"]
    refactor["shared/playbooks/refactoring.md"]
    deleg["shared/delegation.md"]
    orch["ssj/SKILL.md"]
    work["ssj-worker/SKILL.md"]
  end

  subgraph shared["shared/principles/shared/"]
    root["fix-root-causes.md"]
    units["sequence-verifiable-units.md"]
    domain["model-the-domain.md"]
    prove["prove-it-works.md"]
    migrate["migrate-callers-then-delete-legacy-apis.md"]
    reader["minimize-reader-load.md"]
    redesign["redesign-from-first-principles.md"]
    subtract["subtract-before-you-add.md"]
    separate["separate-before-serializing-shared-state.md"]
    evidence["bring-the-evidence.md"]
  end

  subgraph coordinator["shared/principles/coordinator/"]
    protect["protect-the-context.md"]
  end

  subgraph orchestrator["shared/principles/orchestrator/"]
    never["never-block-on-the-human.md"]
  end

  bug --> root
  bug --> units
  feature --> units
  feature --> domain
  feature --> prove
  refactor --> migrate
  refactor --> reader
  refactor --> redesign
  refactor --> subtract
  deleg --> separate
  deleg --> evidence
  orch --> protect
  orch --> never
  orch --> evidence
  work --> units
  work --> prove
```

Every other principle is reached only through its inlined index. Leads also choose principles for each task and brief, so any principle can reach a delegate that way.

## Rules behind the layout

- **Choosing is separate from following.** An index says only when something applies; the guidance lives in its own file, however short. Otherwise reading the index starts the agent following everything in it.
- **Roles look down, never up.** Each role inlines the principle indexes at its level and below, and installs only those principles. Workers see only `principles/shared/`, so a principle they need has to live there.
- **Role-specific guidance goes in the role file.** The playbooks index has two fragments: lead playbooks (Bug fix, Feature, Refactoring) for the orchestrator and coordinator, and self-run playbooks (Investigation, Prototype) for every role. `multi-phase-plan.md` is the orchestrator's alone, so only the orchestrator links to it and installs it. Alignment is written straight into that role file, because it always runs first.
- **The lead runs the playbook and owns the design.** The orchestrator or a coordinator runs it start to finish and writes the design into each task; workers build to the task. Investigation and Prototype are the exceptions a worker may run whole. Guidance on splitting and briefing work belongs in `delegation.md`.
- **The repo owns releasing.** ssj points to the repo's own guidance and adds nothing to it.
- **Botlake explains itself.** Point to `bl about` or `bl prime` for mechanics, and write down only the judgment they leave out.

## Origin

Principles and playbooks are adapted from [pstack](https://github.com/cursor/plugins/tree/main/pstack) (MIT, see `principles/LICENSE.md`, which installs with every role) and maintained here by hand. The principles started from upstream revision `86f7cde`. The playbooks started from the Botlake-adapted `poteto-mode` in the Skillbox repository and were rewritten for ssj roles, keeping its split: the lead owns the plan and design, and workers implement it.
