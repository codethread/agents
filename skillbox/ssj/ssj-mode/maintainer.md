# ssj maintenance

For people changing the skill. Keep it unlinked from the skill's own files, so agents running ssj never load it.

## What each role reads

```mermaid
flowchart TD
  ssj["ssj/SKILL.md"] --> skill["ssj-mode/SKILL.md"]
  skill --> orch
  skill --> coord
  skill --> work

  subgraph roles["roles/"]
    orch["orchestrator.md"]
    coord["coordinator.md"]
    work["worker.md"]
  end

  subgraph principles["principles/"]
    oprin["orchestrator/index.md"]
    cprin["coordinator/index.md"]
    sprin["shared/index.md"]
  end

  subgraph playbooks["playbooks/"]
    plan["multi-phase-plan.md"]
    pindex["index.md"]
    pfiles["one file per playbook"]
  end

  orch --> plan
  roles --> pindex
  pindex --> pfiles

  orch --> oprin
  coord --> cprin
  work --> sprin
  oprin --> cprin
  cprin --> sprin
```

The arrow from the `roles/` box applies to every role. Each principles index also links to one file per principle.

## How work is handed down

```mermaid
flowchart LR
  subgraph lead["Lead follows"]
    orch["roles/orchestrator.md"]
    coord["roles/coordinator.md"]
  end

  subgraph fills["Lead fills in"]
    cbrief["templates/coordinator-brief.md"]
    wbrief["templates/worker-brief.md"]
    task["templates/task.md"]
  end

  subgraph newcoord["New coordinator receives"]
    crole["roles/coordinator.md"]
    cprin["principles/coordinator/index.md"]
  end

  subgraph newworker["New worker receives"]
    wrole["roles/worker.md"]
    sprin["principles/shared/index.md"]
    design["the design: shape, files, build"]
    playbook["a whole Investigation or Prototype, if handed over"]
    chosen["the chosen shared principles"]
  end

  orch --> cbrief
  orch --> wbrief
  orch --> task
  coord --> wbrief
  coord --> task

  cbrief -.-> crole
  cbrief -.-> cprin
  wbrief -.-> wrole
  wbrief -.-> sprin
  task -.-> design
  task -.-> playbook
  task -.-> chosen
```

Solid arrows are links. Dotted arrows are absolute paths the lead fills in. Both leads follow `protocols/delegation.md` throughout, and `playbooks/multi-phase-plan.md` links to it. Both briefs also pass on `ssj-mode/SKILL.md`, and the coordinator brief hands over the playbook and principles in use.

## Direct references to principles

These files cite a principle by path, skipping its index. Check them when you rename, move or change the meaning of a principle. `scripts/ssj-links.test.ts` fails on broken links across the skill and when this diagram falls out of step; the other diagrams are kept up to date by hand.

```mermaid
flowchart LR
  subgraph citing["Cited from"]
    bug["playbooks/bug-fix.md"]
    feature["playbooks/feature.md"]
    refactor["playbooks/refactoring.md"]
    deleg["protocols/delegation.md"]
    orch["roles/orchestrator.md"]
    work["roles/worker.md"]
  end

  subgraph shared["principles/shared/"]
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

  subgraph coordinator["principles/coordinator/"]
    protect["protect-the-context.md"]
  end

  subgraph orchestrator["principles/orchestrator/"]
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

Every other principle is reached only through its index. Leads also choose principles for each task and brief, so any principle can reach a delegate that way.

## Rules behind the layout

- **Choosing is separate from following.** An index says only when something applies; the guidance lives in its own file, however short. Otherwise reading the index starts the agent following everything in it.
- **Roles look down, never up.** Each principles index links to the levels below it. Workers see only `shared/`, so a principle they need has to live there.
- **Role-specific guidance goes in the role file.** Playbooks have one index for everyone. `multi-phase-plan.md` is the orchestrator's alone, so only `roles/orchestrator.md` links to it. Alignment is written straight into that role file, because it always runs first.
- **The lead runs the playbook and owns the design.** The orchestrator or a coordinator runs it start to finish and writes the design into each task; workers build to the task. Investigation and Prototype are the exceptions a worker may run whole. Guidance on splitting and briefing work belongs in `protocols/delegation.md`.
- **The repo owns releasing.** ssj points to the repo's own guidance and adds nothing to it.
- **Botlake explains itself.** Point to `bl about` or `bl prime` for mechanics, and write down only the judgment they leave out.

## Origin

Principles and playbooks are adapted from [pstack](https://github.com/cursor/plugins/tree/main/pstack) (MIT, see `principles/LICENSE`) and maintained here by hand. The principles started from upstream revision `86f7cde`. The playbooks started from the Botlake-adapted `poteto-mode` in the Skillbox repository and were rewritten for ssj roles, keeping its split: the lead owns the plan and design, and workers implement it.
