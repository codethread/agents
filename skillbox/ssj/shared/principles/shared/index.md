---
skillbox:
  omit: true
---

For every role. Match the situation to a principle, then read its file before applying it.

**Design**

- [Foundational Thinking]({{link references/principles/shared/foundational-thinking.md}}): before writing logic; choosing core types, sequencing scaffold and features
- [Redesign from First Principles]({{link references/principles/shared/redesign-from-first-principles.md}}): fitting a new requirement into an existing design
- [Subtract Before You Add]({{link references/principles/shared/subtract-before-you-add.md}}): sequencing an addition, refactor or rewrite
- [Laziness Protocol]({{link references/principles/shared/laziness-protocol.md}}): refactoring, sizing a diff, or tempted to add abstractions, layers or signal threading
- [Minimize Reader Load]({{link references/principles/shared/minimize-reader-load.md}}): reviewing or shaping code that is hard to trace

**Architecture**

- [Model the Domain]({{link references/principles/shared/model-the-domain.md}}): stateful logic, heavy branching, or a shape assumption repeated across files
- [Boundary Discipline]({{link references/principles/shared/boundary-discipline.md}}): wiring validation, error handling or framework adapters
- [Type System Discipline]({{link references/principles/shared/type-system-discipline.md}}): designing types or signatures in a typed language
- [Make Operations Idempotent]({{link references/principles/shared/make-operations-idempotent.md}}): commands, lifecycle steps or loops that must survive crashes and retries
- [Migrate Callers Then Delete Legacy APIs]({{link references/principles/shared/migrate-callers-then-delete-legacy-apis.md}}): introducing a new internal API while old callers exist, with no external users relying on compatibility
- [Separate Before Serializing Shared State]({{link references/principles/shared/separate-before-serializing-shared-state.md}}): concurrent actors, agents included, may write the same file, branch or key

**Verification**

- [Prove It Works]({{link references/principles/shared/prove-it-works.md}}): before declaring any task done
- [Bring the Evidence]({{link references/principles/shared/bring-the-evidence.md}}): before escalating a decision to the user
- [Sequence Verifiable Units]({{link references/principles/shared/sequence-verifiable-units.md}}): multi-step work, and ordering commits or PRs
- [Build the Lever]({{link references/principles/shared/build-the-lever.md}}): non-trivial edits, migrations, analyses or checks that a script could do or prove
- [Test Behavior, Not Implementation]({{link references/principles/shared/test-behavior-not-implementation.md}}): writing, changing or keeping a test
- [Fix Root Causes]({{link references/principles/shared/fix-root-causes.md}}): debugging
- [Attack the Premise]({{link references/principles/shared/attack-the-premise.md}}): two or more fixes sharing one premise have failed the same gate
- [Explain the Number]({{link references/principles/shared/explain-the-number.md}}): before taking a measurement, and before trusting or reporting one
