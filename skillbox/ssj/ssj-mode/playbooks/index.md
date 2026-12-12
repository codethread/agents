# Playbooks

A lead runs a playbook start to finish: the orchestrator, or a coordinator for its slice. Match the work to a playbook, then read its file before starting.

Open a todolist with the playbook's steps copied in first, before any steps of your own. A step you choose not to do stays listed as `skip: <reason>`, and goes in your notes.

- [Investigation](investigation.md): a read-only question; how does X work, why was Y built this way, are we sure about Z, should we do X or Y
- [Bug fix](bug-fix.md): a reported defect
- [Feature](feature.md): new or changed behavior
- [Refactoring](refactoring.md): a change to structure or shape with the same behavior; rename, extract, inline, dedupe, move
- [Prototype](prototype.md): a design or behavioral decision that a throwaway sketch can settle

## Who does what

- **Bug fix, Feature and Refactoring:** you own the diagnosis and the design, and write them into tasks for workers to build, per the [delegation protocol](../protocols/delegation.md). In `base` form you build them yourself.
- **Investigation and Prototype:** they return an answer or a decision rather than code, so you may hand one whole to a worker by naming it in the task's `Playbook` line.
- **Raising with your lead:** a worker or coordinator `mail`s its lead; the orchestrator realigns with the user.
- **Notes:** each playbook ends with what to record. A worker records it in its task notes, a coordinator in its coordinator task, and the orchestrator in the group description.
