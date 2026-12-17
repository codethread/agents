# Recording a new harness version

Use when an installed or writer version is missing from a harness version table. Each harness keeps its table in `references/<harness>.md` and its schema references in `references/<harness>/<version>.md`.

1. Verify the covered schemas against representative records and that version's available source, types or docs. A version number alone proves no compatibility.
2. Record the result:
   - **Schemas unchanged:** add the exact version to the table marked **No change**, linking directly to the existing comprehensive schema reference.
   - **Schemas changed:** create `references/<harness>/<version>.md`. Copy every still-applicable schema detail, caveat and query from the previous reference, then update the differences. Each reference stands alone, with no delta-only files or chains to older references.
   - **Only specific fields verified:** mark the exact version as scoped evidence, not **No change**. Link to the observations and distinguish them from older queries that were not reverified.
3. Record the verification evidence and its scope in the reference or table. Move the latest-reference marker when applicable, and keep older references for older sessions.
4. Edit the source skill in `~/dev/projects/agents/skillbox/harness/agent-session-introspection/`, never a generated installation. Follow that repository's instructions, validate, and commit the updated skill, references and related docs in the agents repository as part of the introspection work.

Done when the version appears in the table, links to its schema reference or explicitly scoped evidence, and the change is committed.
