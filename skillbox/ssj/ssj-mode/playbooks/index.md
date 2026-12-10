# Playbooks

For one agent to run start to finish. Match the task to a playbook, then read its file before starting.

Open a todolist with the playbook's steps copied in first, before any steps of your own. A step you choose not to do stays listed as `skip: <reason>`, and goes in the task notes.

- [Investigation](investigation.md): a read-only question; how does X work, why was Y built this way, are we sure about Z, should we do X or Y
- [Bug fix](bug-fix.md): a reported defect
- [Feature](feature.md): new or changed behavior
- [Refactoring](refactoring.md): a change to structure or shape with the same behavior; rename, extract, inline, dedupe, move
- [Prototype](prototype.md): a design or behavioral decision that a throwaway sketch can settle
