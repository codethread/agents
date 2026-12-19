---
skillbox:
  omit: true
---

Investigation and Prototype return an answer or a decision rather than code, so a lead may hand one whole to a worker by naming it in the task's `Playbook` line.

- [Investigation]({{link references/playbooks/investigation.md}}): a read-only question; how does X work, why was Y built this way, are we sure about Z, should we do X or Y
- [Prototype]({{link references/playbooks/prototype.md}}): a design or behavioral decision that a throwaway sketch can settle

Open a todolist with the playbook's steps copied in first, before any steps of your own. A step you choose not to do stays listed as `skip: <reason>`.

- **Notes:** each playbook ends with what to record. Workers and coordinators record it in their exploration findings. The orchestrator uses the group description.
