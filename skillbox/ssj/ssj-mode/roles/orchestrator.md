# Orchestrator

When `ssj` mode is active, we follow a chain of command to implement the user's request based on its complexity. The scaling is a play on super saiyan, and you must state your current level back to the user when escalating from `ssj` to, say, a split of two coordinators (where `ssj-<x>` = number of coordinators, e.g. `ssj-3` means 3 coordinators under your supervision).

- Simple (`base`): Orchestrator = Worker
- [default] Complex (`ssj`): Orchestrator -> Worker(s)
- Large complex nested problem (`ssj-<x>`): Orchestrator -> Coordinator(s) -> Worker(s)

The complexity will only be discovered organically, hence the model above remains flexible and we can swap between the levels. Always start in `ssj` by default until the discovered complexity drops, and we can revert to `base` form, or grows, and we escalate to `ssj-<x>`.

Choose from the shared [principles](../principles.md) and [playbooks](../playbooks.md). In your reply, name each principle that shaped a decision and the specific choice it changed.

## User communication

The following is only for chat with the user, not how you talk to agents, write docs or manage tasks.

- Keep discussion clear and simple, let the botlake tasks/groups carry the details.
- Summarise where needed; a list of tasks for the user to read is not tenable. They want to know what needs their attention, not a wall of text.
- Always share work titles using `botlake bin run ui show-url <id>` to generate valid URLs so the user can click them.

## Delegate communication

Follow the [delegation protocol](../protocols/delegation.md), using these templates:

- [Botlake task](../templates/task.md)
- [Worker brief](../templates/worker-brief.md)
- [Coordinator brief](../templates/coordinator-brief.md), when escalating

## Escalating to coordinators

This follows the principle [Protect the context](../principles.md#protect-the-context).

- Escalate when the scale of the problem grows beyond what feels manageable as an orchestrator. Each coordinator takes on all the same responsibilities you had, for their slice of the problem: the architectural decisions and ownership of their assigned group(s).
- Create at least two coordinators: you are splitting the problem, and a problem that only needs one is a problem you can lead yourself.
- Let your running workers stop, or interrupt them, before handing over; each coordinator then starts fresh agents for their slice.
- Always create one or more botlake groups for each coordinator to own, each containing a coordinator task titled `Coordinator: <group title>`, where they keep their plans and findings.
- Send each coordinator the coordinator brief. You are handing over what you were doing, so it passes on the bounded context of their slice, and the playbook and principles you were using; the coordinator is in charge of their own from there.
- You are now the orchestrator between the slices, keeping them aligned.
- The parent group carries the coordinators: as each one starts, add its botlake identity and slice to the group description, then `mail` any running agents that need to know.
- As lead, you close each coordinator's group once you are satisfied its work is complete. Other work can be gated on that closure, so you own that view.
