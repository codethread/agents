# Feature

**You own the design and the proof that it works.**

1. Trace every system the change touches until you can say who owns each piece of state and who calls it. Read the code; naming a file is not grounding.
2. Name the data shape and the structure that organizes it, per [Model the Domain](../principles/shared/model-the-domain.md), before writing logic.
3. If the change crosses a function boundary, sketch two structurally different shapes: types, signatures and module boundaries, starting from how a caller would use them. Choose the one where callers need to know least. Record the choice and why the other lost. If the choice affects work beyond your task, `mail` your lead before building on it.
4. Build in small units, verifying and committing each before the next, per [Sequence Verifiable Units](../principles/shared/sequence-verifiable-units.md). When you change something shared, update and verify every consumer.
5. If the same workaround keeps appearing, the sketch is wrong. Return to step 3 instead of patching around it.
6. Verify each of the task's criteria on the real surface, as its user would meet it, per [Prove It Works](../principles/shared/prove-it-works.md). An inconclusive result or a different surface is not a pass, so report it as unverified.

**Task notes:** what you built, the design you chose and why, the evidence for each criterion, and any open decisions.
