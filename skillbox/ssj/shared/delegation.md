---
skillbox:
  omit: true
---

## Delegation

- Delegates already know botlake and its ecosystem; they receive the same primers as you.
- Start delegates in your current lake, with `--cwd REPO --target TASK`. Use the coordinator task for a coordinator. Only the targeted task links to the run. They pick up that repo's agent instructions and skills, while sharing your groups, tasks and `mail`.
- Always give absolute paths to the skills, playbooks and principles you reference: a delegate in another repo will not have the same skills there.
- Give each delegate principles from its own level or below: shared for workers, coordinator or shared for coordinators. Apply those from your own level yourself, and pass on the resulting decision.
- Always state your botlake identity so your delegates may `mail` you during work.
- Delegation follows the Actor Model, arranged as a supervision tree: work flows parent to child, questions and results flow child to parent. `mail` can reach any agent directly, for the rare problem tricky enough to need it.

### Structuring the work

A task is any delegated unit of work: implementation, investigation, prototyping or review. Before writing implementation tasks:

1. Search for historical work with `bl work list --search TEXT` to gather wider context; it includes closed work.
2. Run `bl about work` to learn how tasks, groups, gates and dependencies behave.
3. Settle the unknowns. Delegate an [Investigation]({{link references/playbooks/investigation.md}}) for each question about the existing system, and a [Prototype]({{link references/playbooks/prototype.md}}) for each question that running something would answer. Keep genuine product or preference calls for the user.

Then divide the work into tasks:

- **Always under a group:** reuse an existing group where one fits, or reopen an old one. Its description records the split and why, what the unknowns settled, the alternatives you rejected, and the risks with the task each one lands in.
- **A group is what one lead can manage:** roughly 10–15 implementation tasks, fewer when they are large; investigations, prototypes and reviews do not count. It is a ceiling, not a target, and the judgment is yours. Work that outgrows one group is a reason to escalate.
- **One deliverable per task:** one concrete, measurable change for a single agent. Use the fewest tasks that hold, and keep tightly coupled code with one worker.
- **Blocking work first:** find what everything else waits on, and make it a prerequisite.
- **Parallel where separate:** run tasks side by side when they touch different files, services or layers.
- **One writer at a time:** when two tasks would write the same thing, split it, per [Separate Before Serializing Shared State]({{link references/principles/shared/separate-before-serializing-shared-state.md}}), or order the tasks.
- **Criteria name the evidence:** a command and its expected output, a check on the real surface, or an artifact. If you cannot name it, the task is not scoped yet.
- **Independent verification where mistakes are costly:** add a task for a worker who did not write the change, to run it as its user would and report pass or fail with evidence.
- **Pilot first:** take one task through build and verification before starting the rest, so a flaw in the brief costs one worker instead of all of them. Then update the remaining tasks with what you learned.
- **The user is a last resort:** [Bring the Evidence]({{link references/principles/shared/bring-the-evidence.md}}) before assigning a decision to the user. Assign to them with `--audience HITL --assignee=$(whoami)` only when oracle cannot unblock you, or with their prior consent.

### Kit Lists (optional Hub pilot)

For a batch of related tasks in Hub, give the unlisted `blacksmith` seat one preparation task (`--purpose exploration`) under the group. Repeat `--repo KEY` for each affected repository on every task, including preparation, Scouts and reviews. Launch with `--target` on the preparation task. Give it the worker task IDs, checkouts and stopping points. Ask for a Kit List issue per task. It can use Scouts for bounded lookups.

Read each selection with `bl kit show ISSUE` and check it against the current brief. Resolve gaps as lead. Append the exact `brief` to the normal worker prompt and launch with `--target TASK --context '{"kitIssue":"ISSUE"}'`. Keep other tools available. Workers use their usual handover. When the seat or advice is unavailable, brief the worker directly.

After settlement run `bl kit history GROUP --snapshot` before activity expires. Compare with similar ordinary delegations on the same stack. Include preparation, Scouts, retries and lead effort. Record what workers had to discover for themselves.

### Briefing workers

- Always create one or more botlake tasks for each worker to implement, using the [task template](#task-template); a single task is the norm.
- Settle the design before briefing. Each implementation task's `Design` carries the shape, files and build from the playbook you are running, so the worker builds rather than designs. Every task's criteria name the evidence, per [Structuring the work](#structuring-the-work); a review task is its criteria and the artifact to check.
- Set `--precedent` on the task for each file the worker should copy from.
- Give every worker the [worker brief](#worker-brief) with a concrete stopping point even if the goal proves unreachable. For example, "Stop when you've verified the fix or shown that it requires a change to the public API." Give separate limits when tasks can proceed independently.
- Each template is the full text to use: fill in every `{placeholder}`.

#### Task template

{{include ./templates/task.md}}

#### Worker brief

{{include ./templates/worker-brief.md}}

### Collecting results

Read the delegate's reply with `bl agent show RUN_ID --show-result`, then check each task's Work record. To recover the run ID from a task, find the matching `from_id` in `bl edge list TASK --relation serves`. Verify implementations before accepting them. Close completed tasks separately and leave unfinished tasks open. You own follow-up.

### Scouting

- Lean heavily on `scout` seats for exploration and recon. Let them filter the noise, but the facts are yours to re-read and verify.

### Fresh agents over rework

When the lead, scope or direction of the work changes, let any running worker stop, or interrupt it, then start a fresh agent with the new context it needs. Reuse groups, tasks and existing work as appropriate.
