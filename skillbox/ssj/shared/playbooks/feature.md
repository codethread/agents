---
skillbox:
  omit: true
---

# Feature

**You own the design and the proof that it works. Workers build it.**

1. Trace every system the change touches until you can say who owns each piece of state and who calls it. Scouts and Investigations can do the reading, but read the key code yourself; naming a file is not grounding.
2. Name the data shape and the structure that organizes it, per [Model the Domain]({{link ../principles/shared/model-the-domain.md}}), before any logic is written.
3. If the change crosses a function boundary, sketch two structurally different shapes: types, signatures and module boundaries, starting from how a caller would use them. Choose the one where callers need to know least. Record the choice and why the other lost. When running something would settle the choice, delegate a [Prototype]({{link prototype.md}}).
4. Write the design into tasks, each one's `Design` naming the shape, the files and the build. Order them into small units that each end in a check, per [Sequence Verifiable Units]({{link ../principles/shared/sequence-verifiable-units.md}}). When the change touches something shared, every consumer and its verification belongs in a task.
5. Delegate the tasks and review each diff against the design yourself.
6. If workers keep reaching for the same workaround, or report that the design does not hold, the sketch is wrong. Return to step 3 and update the open tasks.
7. Review each worker's evidence for its criteria, then verify the integrated feature on the real surface, as its user would meet it, per [Prove It Works]({{link ../principles/shared/prove-it-works.md}}). An inconclusive result or a different surface is not a pass, so report it as unverified.

**Notes:** what was built, the design you chose and why, the evidence for the integrated feature, and any open decisions.
