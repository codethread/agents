---
name: agent-session-introspection
description: "Use when inspecting Pi, Claude Code or Codex sessions or transcripts."
---

# Agent Session Introspection

Session forensics for agent harnesses: locate a session, extract dialogue, audit tool activity and check usage. Keep session files read-only.

## 1. Pick the harness

Read the harness reference before running any query. Pick the harness the user names or the supplied path or session belongs to; when neither identifies one, use the harness you are running in.

| Harness     | Version command    | Reference                                                       |
| ----------- | ------------------ | --------------------------------------------------------------- |
| Claude Code | `claude --version` | [references/claude-code.md]({{link references/claude-code.md}}) |
| Codex       | `codex --version`  | [references/codex.md]({{link references/codex.md}})             |
| Pi          | `pi --version`     | [references/pi.md]({{link references/pi.md}})                   |

## 2. Version first

Run the version command and record the installed version. Locate the session with the harness reference, then find the version that wrote it; the harness reference says where that evidence lives.

```text
Run version command -> locate session -> inspect writer version
  |-- listed in the harness version table -> read that schema reference
  `-- absent or ambiguous -> use the latest schema reference
```

Read the selected schema reference before using its queries. If the table lists only scoped evidence for a writer, validate any additional fields you need against representative records. Infer nothing about the release from timestamps. A resumed session can span several writer versions; use the matching evidence for each.

When the installed or writer version is missing from the table, record it by following [references/new-version.md]({{link references/new-version.md}}), even when the latest reference's queries work. If queries fail or shapes differ, investigate the actual records before reading an empty result as missing activity.

## 3. Prefer stable sources

Start with the harness reference's stable dialogue log and cost tool. [Botlake Identity](https://github.com/codethread/botlake/blob/main/plugins/identity/README.md#capture-dialogue-locally) produces schema-v1 records with a `botlake` evidence envelope. Use those records for dialogue; a prompt event, user role, or missing evidence does not prove human authorship.

Correlate repeated records with native turn or message IDs before counting them. Do not deduplicate on text alone: a person can send the same words twice. Use the versioned native transcript for missing or malformed logs and for questions the stable log cannot answer, such as stronger attribution evidence or voice segments. Keep uncertain inputs separate from attributed human messages.
