---
skillbox:
  omit: true
---

# Investigation

**You own the answer.** The work is read-only: the deliverable is a cited explanation or a recommendation.

1. State the question and your interpretation of it. Note whether it asks how something works, why it is that way, or which option to choose.
2. Trace the answer through the real code, from entry point to effect. For a "why", read the history too: commits, PRs and closed botlake tasks. When running something would settle a fact, run it rather than infer it.
3. Try to disprove your answer. Look for the caller, config or edge case that would make it wrong, and resolve what you find.
4. Write the answer, citing `file:line` for each claim and labelling it measured, inferred or a guess.
   - **Explanation:** overview, key concepts, how it works, where things live, gotchas. Drop any that do not apply.
   - **Decision:** your recommendation, with a tradeoffs table.

**Notes:** the answer, with your real judgment. Say so if the premise is wrong. If it calls for a code change, name the playbook that fits; the change is separate work.
