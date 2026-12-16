---
skillbox:
  omit: true
---

Investigation and Prototype return an answer or a decision rather than code, so a lead may hand one whole to a worker by naming it in the task's `Playbook` line.

- [Investigation](references/playbooks/investigation.md): a read-only question; how does X work, why was Y built this way, are we sure about Z, should we do X or Y
- [Prototype](references/playbooks/prototype.md): a design or behavioral decision that a throwaway sketch can settle

Open a todolist with the playbook's steps copied in first, before any steps of your own. A step you choose not to do stays listed as `skip: <reason>`, and goes in your notes.

- **Raising with your lead:** a worker or coordinator `mail`s its lead; the orchestrator realigns with the user.
- **Notes:** each playbook ends with what to record. A worker records it in its task notes, a coordinator in its coordinator task, and the orchestrator in the group description.
