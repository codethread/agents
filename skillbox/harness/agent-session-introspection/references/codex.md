# Codex Session Introspection

Operational notes and a small jq cookbook for inspecting Codex session history.

## Versions

Writer version: `session_meta.payload.cli_version` in raw rollouts. The desktop app can run a different version from the shell CLI.

| Harness version      | Schema reference                                                                      | Verification                                                       |
| -------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `0.178.0-alpha.5`    | [Desktop client input]({{link codex/0.176.0-alpha.10.md}}#additional-scoped-evidence) | Scoped: ordinary client-input records and `client_id`              |
| `0.177.4`            | [CLI exec source]({{link codex/0.176.0-alpha.10.md}}#additional-scoped-evidence)      | Scoped: isolated `exec` submission and rollout source              |
| `0.176.0-alpha.10`   | [0.176.0-alpha.10]({{link codex/0.176.0-alpha.10.md}}) — latest reference             | Observed realtime roles and desktop client versus handoff evidence |
| `0.165.0-alpha.1.2`  | [references/codex/0.165.0-alpha.1.2.md]({{link codex/0.165.0-alpha.1.2.md}})          | Observed final-answer phase and realtime transcript stream         |
| `0.156.1`            | [references/codex/0.156.1.md]({{link codex/0.156.1.md}})                              | Baseline                                                           |
| `0.155.0-alpha.16.4` | [references/codex/0.156.1.md]({{link codex/0.156.1.md}})                              | Yes — covered rollout fields match local app records               |

## Prefer the stable dialogue log

[Botlake Identity](https://github.com/codethread/botlake/blob/main/plugins/identity/README.md#capture-dialogue-locally) writes a stable schema-v1 JSONL dialogue log to:

```text
${XDG_STATE_HOME:-$HOME/.local/state}/codex-dialogue/<session-id>.jsonl
```

Prefer schema-v1 records with a `botlake` evidence envelope for dialogue and file/tool activity. Hook submissions can come from CLI automation, and a missing reply does not invalidate a submission.

Use raw Codex rollouts for missing or malformed stable logs, source attribution, or voice speech not captured by hooks. Follow the selected version reference for realtime segments and avoid counting promoted speech twice:

```text
${CODEX_HOME:-$HOME/.config/codex}/sessions/YYYY/MM/DD/rollout-*.jsonl
```

## Variables

| Variable       | Value                                                  | Notes                               |
| -------------- | ------------------------------------------------------ | ----------------------------------- |
| `DLG_DIR`      | `${XDG_STATE_HOME:-$HOME/.local/state}/codex-dialogue` | Stable harness dialogue logs        |
| `DLG`          | `DLG_DIR/<session-id>.jsonl`                           | One JSONL file per Codex session id |
| `CODEX_ROOT`   | `${CODEX_HOME:-$HOME/.config/codex}`                   | Codex config/state root             |
| `RAW_SESSIONS` | `CODEX_ROOT/sessions`                                  | Raw rollout JSONL fallback          |

## Finding sessions

```bash
DLG_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/codex-dialogue"

# Current session when Codex exposes the id in the environment.
DLG="$DLG_DIR/$CODEX_SESSION_ID.jsonl"

# Most recent dialogue logs.
ls -t "$DLG_DIR"/*.jsonl 2>/dev/null | head -10

# Most recent log for the current working directory.
rg -l --fixed-strings "\"cwd\":\"$PWD\"" "$DLG_DIR"/*.jsonl |
  xargs ls -t 2>/dev/null | head -1

# Find a session by text seen in the UI.
rg -il --fixed-strings 'text from the message' "$DLG_DIR"/*.jsonl |
  xargs ls -t 2>/dev/null | head -1

# Confirm a hit by showing matching prompts.
DLG=<path-from-above>
jq -r 'select(.v==1 and (.botlake | type=="object")) |
  select(.event=="prompt" and (.text | ascii_downcase | contains("text from the message"))) |
  "\(.ts)  \(.text[:160])"' "$DLG"
```

If `CODEX_SESSION_ID` is not set, locate the session by cwd or message text.
That is usually more reliable than guessing from timestamps.

## Reading the dialogue log

Check that the JSONL parses before treating it as complete. Use the read-only raw fallback for malformed logs.

```bash
identity_dialogue() {
  jq -c 'select(.v==1 and (.botlake | type=="object"))' "$DLG"
}

# Prompt and reply events in log order.
identity_dialogue | jq -r 'select(.event=="prompt" or .event=="reply") |
  "[\(.event)] \(.text)"'

# File and tool events; shell commands can have no file path.
identity_dialogue | jq -r 'select(.event=="file") |
  "\(.ts)\t\(.tool)\t\(.file_path // .command // "")"'
```

## Finding raw rollouts

Use raw rollouts for sessions without dialogue capture or questions the stable
log cannot answer. This repo uses `~/.config/codex`; honor `CODEX_HOME` when set.

```bash
CODEX_ROOT="${CODEX_HOME:-$HOME/.config/codex}"
rg --files "$CODEX_ROOT/sessions" | rg 'rollout-.*\.jsonl$' |
  xargs ls -t 2>/dev/null | head -10
rg -il --fixed-strings 'text from the message' "$CODEX_ROOT/sessions" |
  xargs ls -t 2>/dev/null | head -1
RAW=<path-from-above>
jq -r 'select(.type=="session_meta") | .payload.cli_version' "$RAW"
```
