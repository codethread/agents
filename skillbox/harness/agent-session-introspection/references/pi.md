# Pi Session Introspection

Operational notes and a small jq cookbook for inspecting Pi session files.

## Versions

The session header's `version` is the **file-format version**, not the Pi release. Use explicit release metadata when available; a header value of `3` alone does not identify a Pi release.

| Harness version            | Schema reference                                           | Verification                                                             |
| -------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------ |
| `1.10.0` (Pi-Bolt `1.4.9`) | [Scoped input evidence](#pi-1100-input-evidence)           | Observed format 3 and print/JSON input source; no full schema comparison |
| `1.0.0`                    | [references/pi/0.99.1.md](pi/0.99.1.md)                    | No change — verified 2026-10-02                                          |
| `0.99.1`                   | [references/pi/0.99.1.md](pi/0.99.1.md) — latest reference | Changed — message fields; no new entry types                             |
| `0.87.1`                   | [references/pi/0.87.1.md](pi/0.87.1.md)                    | Baseline                                                                 |

### Pi 1.10.0 input evidence

Local verification on 2026-12-17 used Pi `1.10.0` (Pi-Bolt `1.4.9`). The installed extension docs distinguish `ctx.mode` from the `input` event's `source`. Isolated `--print` and `--mode json` submissions both reported `input.source: "interactive"`; use `ctx.mode` and Botlake managed-run evidence rather than assuming `interactive` means someone typed the text. The sampled native session used file format 3, and the user message carried role, content and timestamp, not equivalent input-source evidence. Use the [latest full reference](pi/0.99.1.md) as a starting point and verify fields not covered here before relying on them.

## Prefer the stable dialogue log for dialogue

Botlake Identity on opted-in hosts, or the Agents `dialogue-capture` extension elsewhere, writes `${XDG_STATE_HOME:-$HOME/.local/state}/pi-dialogue/<session-id>.jsonl`. Prefer the [stable dialogue log](https://github.com/codethread/agents/blob/main/plugins/harness/README.md#schema-v1) and its optional `botlake` evidence for Q&A. Use the selected raw-session reference for missing or malformed logs, tool audits, costs and branches. A user message in the raw session does not distinguish a human from headless or injected input.

## Variables

| Variable       | Value                                                   | Notes                   |
| -------------- | ------------------------------------------------------- | ----------------------- |
| `SESSION_DIR`  | `~/.pi/agent/sessions/`                                 | Session storage         |
| `CWD_ENCODING` | Strip leading `/`, replace `/` with `-`, wrap with `--` | Used in directory names |
| `SESSION_GLOB` | `SESSION_DIR/--<CWD_ENCODING>--/*.jsonl`                | Sessions for a cwd      |

## Finding sessions

```bash
# Sessions for the current directory, newest first
S=~/.pi/agent/sessions/--$(pwd | sed 's|^/||;s|/|-|g')--
ls -t "$S"/*.jsonl 2>/dev/null | head -10

# Most recent session for this directory
SESSION=$(ls -t "$S"/*.jsonl 2>/dev/null | head -1)

# Header info
head -1 "$SESSION" | jq '{id: .id, cwd: .cwd, started: .timestamp, parentSession}'

# Find named sessions
for f in "$S"/*.jsonl; do
  name=$(jq -r 'select(.type == "session_info") | .name' "$f" 2>/dev/null | tail -1)
  [ -n "$name" ] && echo "$name → $f"
done
```

## Schema sources

Use the installed Pi package’s `docs/session-format.md`, `docs/sessions.md`,
`docs/message-types.md`, `docs/compaction.md`, and `dist/core/session-manager.d.ts`
when verifying a new release. In the agents checkout these are under
`node_modules/@earendil-works/pi-coding-agent/`; do not assume a separate
`~/.pi/pi-source` checkout matches the installed release.
