---
skillbox:
  omit: true
---

# Refactoring

**You own the contract. The structure changes and the behavior does not. Workers make the moves.** If you uncover a bug or a missing feature, make it its own task.

1. Pin the current behavior before any structure moves, with a characterization test, snapshot or equivalence script that passes now. Existing tests count if they cover what is about to move. Type checks and lint are not a pin. Writing the pin can be the first task; every move task depends on it.
2. Name the target shape: the modules, types and call graph you would build today, per [Redesign from First Principles]({{link ../principles/shared/redesign-from-first-principles.md}}). It must remove branches, layers or invalid states. If the current shape is already clear and local, say so and stop.
3. Plan removal first: dead code, one-caller wrappers, redundant validators, orphan references. See [Subtract Before You Add]({{link ../principles/shared/subtract-before-you-add.md}}).
4. Write the removals and moves into tasks, each one's `Design` naming the files and the symbols that move. Keep each step small enough to hold the pin green and be committed on its own. For an API reshape, follow [Migrate Callers Then Delete Legacy APIs]({{link ../principles/shared/migrate-callers-then-delete-legacy-apis.md}}). After a rename, the task includes searching strings, prose and docs for the old name.
5. Delegate the tasks and review each diff against the target shape yourself.
6. Prove the behavior is unchanged on the real artifact. For a larger reshape, diff old and new outputs with a script.
7. Compare before and after per [Minimize Reader Load]({{link ../principles/shared/minimize-reader-load.md}}). Revert any part that does not make the code easier to follow.

**Notes:** the structure that changed, the pin you held it against, the proof of equivalence, what got easier to read, and what you reverted.
