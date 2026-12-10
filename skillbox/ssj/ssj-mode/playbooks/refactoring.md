# Refactoring

**You own the contract. The structure changes and the behavior does not.** If you uncover a bug or a missing feature, `mail` your lead so it becomes its own task.

1. Pin the current behavior before any structure moves, with a characterization test, snapshot or equivalence script that passes now. Existing tests count if they cover what you are about to move. Type checks and lint are not a pin.
2. Name the target shape: the modules, types and call graph you would build today, per [Redesign from First Principles](../principles/shared/redesign-from-first-principles.md). It must remove branches, layers or invalid states. If the current shape is already clear and local, say so and stop.
3. Remove first: dead code, one-caller wrappers, redundant validators, orphan references. See [Subtract Before You Add](../principles/shared/subtract-before-you-add.md).
4. Move in small steps, keeping the pin green and committing each one. For an API reshape, follow [Migrate Callers Then Delete Legacy APIs](../principles/shared/migrate-callers-then-delete-legacy-apis.md). After a rename, search strings, prose and docs for the old name.
5. Prove the behavior is unchanged on the real artifact. For a larger reshape, diff old and new outputs with a script.
6. Compare before and after per [Minimize Reader Load](../principles/shared/minimize-reader-load.md). Revert any part that does not make the code easier to follow.

**Task notes:** the structure that changed, the pin you held it against, the proof of equivalence, what got easier to read, and what you reverted.
