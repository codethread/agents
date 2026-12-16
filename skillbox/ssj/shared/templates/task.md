---
skillbox:
  omit: true
---

```markdown
## What

{the concrete change in a sentence or two; use the criteria of the botlake task to capture the definition of done}

## Why

{botlake tasks show the parent group's context, so do not repeat it; only add the bounded 'why' of this task within its context}

## Design

{the design you settled while running your playbook; the worker builds to it. Implementation tasks only}

- Shape: {the data shape and the structure that organizes it, with the types and signatures callers see; or "no new shape"}
- Files:
  - Edit `{path}`
  - Create `{path}`
  - Delete `{path}`
- Build:
  - {one change: the symbol and the file}

## How

- Playbook [only when handing over a whole Investigation or Prototype]: {absolute path of the playbook}
- Principles:
  - {absolute path of each relevant shared principle}
- Skills:
  - {absolute path of each relevant skill's SKILL.md}

## Tooling [optional]

{tooling = shared active ports, servers and other resources agents should use or share}

## Misc [optional]

{anything that doesn't fit the above but is required}
```
