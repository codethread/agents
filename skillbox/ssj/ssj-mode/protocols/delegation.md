# Delegation

- Delegates already know botlake and its ecosystem; they receive the same primers as you.
- Start delegates in your current lake, with `--cwd` set to the repo they will work in. They pick up that repo's agent instructions and skills, while sharing your groups, tasks and `mail`.
- Always give absolute paths to the skills, playbooks and principles you reference: a delegate in another repo will not have the same skills there.
- Give each delegate principles from its own level or below: shared for workers, coordinator or shared for coordinators. Apply those from your own level yourself, and pass on the resulting decision.
- Always state your botlake identity so your delegates may `mail` you during work.
- Delegation follows the Actor Model, arranged as a supervision tree: work flows parent to child, questions and results flow child to parent. `mail` can reach any agent directly, for the rare problem tricky enough to need it.

## Structuring the work

Run `bl about work` before creating any tasks, to learn how tasks, groups, gates and dependencies behave. Then divide the work between them:

- **One deliverable per task:** one concrete, measurable change for a single agent. Use the fewest tasks that hold, and keep tightly coupled code with one worker.
- **Blocking work first:** find what everything else waits on, and make it a prerequisite.
- **Parallel where separate:** run tasks side by side when they touch different files, services or layers.
- **One writer at a time:** when two tasks would write the same thing, split it, per [Separate Before Serializing Shared State](../principles/shared/separate-before-serializing-shared-state.md), or order the tasks.
- **Criteria name the evidence:** a command and its expected output, a check on the real surface, or an artifact. If you cannot name it, the task is not scoped yet.
- **Independent verification where mistakes are costly:** add a task for a worker who did not write the change, to run it as its user would and report pass or fail with evidence.

## Briefing workers

- Always create one or more botlake tasks for each worker to implement, using the task template; a single task is the norm.
- Workers must receive the worker brief. You decide who closes each task, and say so in the brief.
- Each template is the full text to use: fill in every `{placeholder}`.

## Fresh agents over rework

When the lead, scope or direction of the work changes, let any running worker stop, or interrupt it, then start a fresh agent with the new context it needs. Reuse groups, tasks and existing work as appropriate.
