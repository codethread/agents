# Bug fix

**You own the cause, not only the symptom.** Every line you ship traces to runtime evidence. When evidence refutes a hypothesis, revert what it motivated.

1. Reproduce the bug on the surface where it was reported. If it will not reproduce directly, synthesize the trigger, tighten the conditions or add instrumentation until it fires. If you still cannot reach it, `mail` your lead with what you tried.
2. Binary-search the cause. List the candidate hypotheses, seeded from the code path and its recent history. Each pass, take the split that rules out the most, get runtime evidence and eliminate. Finish when one mechanism survives and you have watched it happen, per [Fix Root Causes](../principles/shared/fix-root-causes.md).
3. Make the reproduction executable. Where a cheap, local test path exists, write the failing test and confirm it fails for the intended reason. Otherwise script the closest check you can rerun.
4. Make the smallest fix the evidence justifies. Look for the same fault elsewhere and fix those too. If the fix outgrows your task, `mail` your lead.
5. Verify on the same surface as step 1: the original reproduction now passes. An inconclusive result or a different surface is not a pass, so report it as unverified.
6. Commit the failing test before the fix, per [Sequence Verifiable Units](../principles/shared/sequence-verifiable-units.md).

**Task notes:** what was broken, the root cause, the fix, and the failing-then-passing output verbatim.
