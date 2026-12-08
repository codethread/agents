---
name: agent-session-introspection
description: "Use when inspecting Pi, Claude Code or Codex sessions or transcripts."
---

# Agent Session Introspection

Session forensics for agent harnesses: locate a session, extract dialogue, audit tool activity and check usage. Keep session files read-only.

## 1. Pick the harness

Read the harness reference before running any query. Pick the harness the user names or the supplied path or session belongs to; when neither identifies one, use the harness you are running in.

| Harness     | Version command    | Reference                                              |
| ----------- | ------------------ | ------------------------------------------------------ |
| Claude Code | `claude --version` | [references/claude-code.md](references/claude-code.md) |
| Codex       | `codex --version`  | [references/codex.md](references/codex.md)             |
| Pi          | `pi --version`     | [references/pi.md](references/pi.md)                   |

## 2. Version first

Run the version command and record the installed version. Locate the session with the harness reference, then find the version that wrote it; the harness reference says where that evidence lives.

```text
Run version command -> locate session -> inspect writer version
  |-- listed in the harness version table -> read that schema reference
  `-- absent or ambiguous -> use the latest schema reference
```

Read the selected schema reference before parsing schema-dependent fields or using its queries. Infer nothing about the release from timestamps. A resumed session can span several writer versions; use the matching reference for each.

When the installed or writer version is missing from the table, record it by following [references/new-version.md](references/new-version.md), even when the latest reference's queries work. If queries fail or shapes differ, investigate the actual records before reading an empty result as missing activity.

## 3. Prefer stable sources

Each harness reference names the stable dialogue log this repo's harness capture writes, and any cost tool to defer to. Use those first; parse raw transcripts only for questions they cannot answer. The shared dialogue log schema is [harness dialogue schema v1](https://github.com/codethread/agents/blob/main/plugins/harness/README.md#schema-v1).
