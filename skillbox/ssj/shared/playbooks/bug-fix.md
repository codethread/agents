---
skillbox:
  omit: true
---

# Bug fix

**You own the cause, not only the symptom. Workers build the fix.** Every line that ships traces to runtime evidence. When evidence refutes a hypothesis, revert what it motivated.

1. Reproduce the bug yourself on the surface where it was reported. If it will not reproduce directly, synthesize the trigger, tighten the conditions or add instrumentation until it fires. If you still cannot reach it, raise what you tried with your lead.
2. Binary-search the cause. List the candidate hypotheses, seeded from the code path and its recent history. Each pass, take the split that rules out the most, get runtime evidence and eliminate; scouts and Investigations can check a hypothesis for you. Finish when one mechanism survives and you have watched it happen, per [Fix Root Causes]({{link ../principles/shared/fix-root-causes.md}}).
3. Design the smallest fix the evidence justifies, and look for the same fault elsewhere. If the fix crosses a function boundary, design it per [Feature]({{link feature.md}}) steps 2 and 3.
4. Write the fix into tasks. The first makes the reproduction executable: where a cheap, local test path exists, a failing test confirmed to fail for the intended reason, otherwise the closest rerunnable script. It is committed before the fix, per [Sequence Verifiable Units]({{link ../principles/shared/sequence-verifiable-units.md}}).
5. Delegate the tasks and review each diff against the design yourself.
6. Verify on the same surface as step 1: the original reproduction now passes. An inconclusive result or a different surface is not a pass, so report it as unverified.

**Notes:** what was broken, the root cause, the fix, and the failing-then-passing output verbatim.
