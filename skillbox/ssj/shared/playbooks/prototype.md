---
skillbox:
  omit: true
---

# Prototype

**You own the experiment and the recommendation. The code is throwaway.** Speed beats polish here: skip production frameworks, tests and abstractions, and put the rigor into choosing well.

1. Name the decision the prototype exists to make: a layout, an interaction, a behavior, a timing or an approach. If there is no decision to make, raise it with your lead.
2. When the design space is open, look for prior art first and note the directions worth trying, including ones nobody asked for.
3. Build in a scratch directory outside production source. For a visual decision, use plain HTML/CSS/JS or the lightest stack that shows the idea. For a behavioral or timing decision, use the smallest script that exercises the question.
4. Put competing variants behind one switcher, each labelled, so they can be compared side by side.
5. Observe the thing you are deciding. Screenshot each variant and drive the interaction, or log the timing and output.
6. Recommend one option from what you observed, with the tradeoffs. The real build is a separate task.

**Notes:** the decision, the variants, the evidence for each, your recommendation and the scratch path. State that the code is throwaway.
