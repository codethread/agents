# Shared principles

For every role. Match the situation to a principle, then read its file before applying it.

**Design**

- [Foundational Thinking](foundational-thinking.md): before writing logic; choosing core types, sequencing scaffold and features
- [Redesign from First Principles](redesign-from-first-principles.md): fitting a new requirement into an existing design
- [Subtract Before You Add](subtract-before-you-add.md): sequencing an addition, refactor or rewrite
- [Laziness Protocol](laziness-protocol.md): refactoring, sizing a diff, or tempted to add abstractions, layers or signal threading
- [Minimize Reader Load](minimize-reader-load.md): reviewing or shaping code that is hard to trace

**Architecture**

- [Model the Domain](model-the-domain.md): stateful logic, heavy branching, or a shape assumption repeated across files
- [Boundary Discipline](boundary-discipline.md): wiring validation, error handling or framework adapters
- [Type System Discipline](type-system-discipline.md): designing types or signatures in a typed language
- [Make Operations Idempotent](make-operations-idempotent.md): commands, lifecycle steps or loops that must survive crashes and retries
- [Migrate Callers Then Delete Legacy APIs](migrate-callers-then-delete-legacy-apis.md): introducing a new internal API while old callers exist, with no external users relying on compatibility
- [Separate Before Serializing Shared State](separate-before-serializing-shared-state.md): concurrent actors, agents included, may write the same file, branch or key

**Verification**

- [Prove It Works](prove-it-works.md): before declaring any task done
- [Bring the Evidence](bring-the-evidence.md): before escalating a decision to the user
- [Sequence Verifiable Units](sequence-verifiable-units.md): multi-step work, and ordering commits or PRs
- [Build the Lever](build-the-lever.md): non-trivial edits, migrations, analyses or checks that a script could do or prove
- [Test Behavior, Not Implementation](test-behavior-not-implementation.md): writing, changing or keeping a test
- [Fix Root Causes](fix-root-causes.md): debugging
- [Attack the Premise](attack-the-premise.md): two or more fixes sharing one premise have failed the same gate
- [Explain the Number](explain-the-number.md): before taking a measurement, and before trusting or reporting one
