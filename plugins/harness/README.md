# Harness Plugin

Claude Code and Codex dialogue-capture hooks, plus Claude window-title hooks. Skill content and former slash commands are distributed separately through Skillbox; the plugin contains only hooks.

## Contents

- `.claude-plugin/hooks/` — Claude Code dialogue-capture and window-title hooks (below)
- `.codex-plugin/hooks/` — Codex dialogue-capture hooks (below)
- `hooks-reference.md` — vendored copy of the official Claude Code hooks reference

## Dialogue capture hooks

Claude Code's on-disk session transcripts are officially internal and can change on any release. These hooks capture the parts we care about through the supported hook interface at the moment they happen, into a JSONL log whose schema **we** own. Downstream tooling (Q&A extraction, jq scripts) should consume this log, not the raw transcripts.

Pi sessions get the same treatment from this repo's `pi/extensions/dialogue-capture` extension, which writes the same schema to the sibling `pi-dialogue/` directory (Pi-specific mapping and divergences in that extension's README). Codex sessions get the same forward-only treatment from `capture.sh`, which writes to the sibling `codex-dialogue/` directory.

### Writer selection

By default, Agents writes the dialogue logs. On hosts configured for Botlake Identity dialogue capture, a regular, non-symlink file at `${XDG_STATE_HOME:-$HOME/.local/state}/botlake/dialogue.enabled` makes these Codex and Claude hooks and the Agents Pi extension skip all dialogue writes, including Codex raw debug capture. The state root must be absolute. Botlake Identity writes to the same per-harness paths using schema v1. The marker does not enable or install the Identity plugin; opt in only after that plugin is ready in the harnesses you use. Removing the marker restores the Agents writers. Claude window titles and Pi's debug reader work either way.

Older Agents plugin copies do not honor the marker. During rollout, overlapping writers can append records for the same turn. Check writer evidence and native session records before counting or attributing duplicate-looking entries.

The schema tables and queries below are the shared reference for all harness dialogue logs. The Agents Claude hook listens to four events and appends one JSON object per line to:

```text
${XDG_STATE_HOME:-$HOME/.local/state}/claude-dialogue/<session_id>.jsonl
```

Codex uses `plugins/harness/.codex-plugin/hooks/capture.sh` and appends to:

```text
${XDG_STATE_HOME:-$HOME/.local/state}/codex-dialogue/<session_id>.jsonl
```

### Schema (v1)

Every record shares an envelope. The hook mappings below describe the Agents writers; producers can differ in which events and fields they observe.

| Field            | Value                                                                                                                                                           |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `v`              | Schema version, `1`                                                                                                                                             |
| `event`          | `session_start` \| `prompt` \| `reply` \| `file` \| `session_end`                                                                                               |
| `ts`             | Capture time, ISO 8601 UTC                                                                                                                                      |
| `session_id`     | Claude Code session id (also the filename)                                                                                                                      |
| `prompt_id`      | UUID of the prompt being (or last) processed — `session_end` carries the final prompt's id; null before any prompt (or Claude < v2.1.196)                       |
| `cwd`            | Working directory when the event fired                                                                                                                          |
| `model`          | Active model id when known, otherwise `null`. Claude reads the latest assistant `message.model` from the transcript for `reply` records; Pi uses `provider/id`. |
| `thinking_level` | Active thinking/effort level when known, otherwise `null`. Claude maps hook `effort.level` / `$CLAUDE_EFFORT`; Pi maps `pi.getThinkingLevel()`.                 |

Botlake Identity records can also carry an optional `botlake` object:

| Field in `botlake` | Value                                                                           |
| ------------------ | ------------------------------------------------------------------------------- |
| `managed`          | Boolean: a Botlake-managed invocation (`BL_RUN_REFERENCE`)                      |
| `run_id`           | Bound Botlake run ID, or `null`                                                 |
| `mode`             | Pi `ctx.mode`, Claude `CLAUDE_CODE_ENTRYPOINT`, or `null`; Codex uses `null`    |
| `source`           | Pi `input.source` when available, otherwise `null`; Claude and Codex use `null` |
| `transcript_path`  | Native transcript path when available, otherwise `null`                         |

These fields are evidence, not authorship labels. A prompt event or Pi source `interactive` does not prove a person typed the text. A record without `botlake` does not establish authorship either.

Per-event fields:

| `event`       | Source hook                                        | Extra fields                                                                                                        |
| ------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `prompt`      | `UserPromptSubmit`                                 | `text` — what the user submitted, before any expansion                                                              |
| `reply`       | `Stop`                                             | `text` — the assistant's final response text only (mid-turn preamble between tool calls is excluded by the harness) |
| `file`        | `PostToolUse` on `Read\|Edit\|Write\|NotebookEdit` | `tool`, `file_path`                                                                                                 |
| `session_end` | `SessionEnd`                                       | `reason` — `clear`, `resume`, `logout`, `prompt_input_exit`, …                                                      |

Codex event mapping:

| `event`         | Source hook        | Extra fields                                                                                         |
| --------------- | ------------------ | ---------------------------------------------------------------------------------------------------- |
| `session_start` | `SessionStart`     | `reason` — start source when Codex provides it                                                       |
| `prompt`        | `UserPromptSubmit` | `text` — what the user submitted                                                                     |
| `reply`         | `Stop`             | `text` — assistant final response, only when Codex includes it in the hook payload                   |
| `file`          | `PostToolUse`      | `tool`, `file_path`, `command` — `file_path` is null for tools such as shell commands without a path |

### Example queries

```bash
DLG_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/claude-dialogue"
DLG="$DLG_DIR/<session-id>.jsonl"
# From inside a session, the agent's own log is:
DLG="$DLG_DIR/$CLAUDE_CODE_SESSION_ID.jsonl"

# Q&A transcript. Stop-blocking hooks (e.g. /goal) make Stop fire more than
# once per prompt, so keep only the last reply per prompt_id.
jq -sr '
  (map(select(.event=="reply")) | group_by(.prompt_id) | map(.[-1])) as $replies |
  (map(select(.event=="prompt")) + $replies) | sort_by(.ts) |
  .[] | "## \(.event) (\(.ts))\n\(.text)\n"' "$DLG"

# Files read
jq -r 'select(.event=="file" and .tool=="Read") | .file_path' "$DLG" | sort -u

# Files modified
jq -r 'select(.event=="file" and .tool!="Read") |
  "\(.tool)\t\(.file_path)"' "$DLG" | sort -u

# Most recent session log for a project directory
rg -l --fixed-strings "\"cwd\":\"$PWD\"" "$DLG_DIR"/*.jsonl | xargs ls -t 2>/dev/null | head -1
```

### Caveats for the Agents writers

- **Forward-only**: sessions run before the plugin (or with it disabled) have no log; use the harness's native session transcript for those.
- `reply` records come from the `Stop` hook, which does not fire on user interrupts — an interrupted turn has a `prompt` with no matching `reply`.
- A Stop-blocking hook (e.g. a `/goal` condition) makes `Stop` fire once per attempted stop, so one `prompt` can have several `reply` records; only the last per `prompt_id` is the turn's final answer. Dedupe as in the Q&A query above.
- `prompt` text is the raw submission: slash commands appear as typed (e.g. `/goal ...`), not expanded.
- Claude does not expose the active model on per-turn hook payloads. The capture hook reads the latest assistant `message.model` from the transcript for `reply` records; prompt/file/session-end records use `null` rather than guessing from a previous turn. Claude thinking is `effort.level`; it is captured only when the hook payload or `$CLAUDE_EFFORT` provides it.
- Codex capture is forward-only and does not parse `~/.codex/sessions`. Unsupported fields stay `null`; `reply` records are emitted only if the `Stop` hook payload contains final assistant text. There is no Codex `SessionEnd` hook in the current manual, so Codex logs `session_start` but not `session_end`.
- When Agents owns Codex capture, launch a fresh Codex process with `CODEX_DIALOGUE_CAPTURE_DEBUG=1` to append raw hook payloads to `${XDG_STATE_HOME:-$HOME/.local/state}/codex-dialogue/debug/raw.jsonl`.
- The capture script never blocks a session: on any failure (missing `jq`, unwritable state dir) it exits 0 and drops the record.
- Cost/token accounting is out of scope; use `ccusage`.

## Window-title hook

Mirrors Pi's `pi/extensions/ui/tmux-window-title` for Claude Code: after the first user prompt in a session, name the tmux window, Rex tab, or terminal title bar after the task.

`.claude-plugin/hooks/window-title.sh` runs on `UserPromptSubmit`. On the first prompt it claims a per-session sentinel at:

```text
${XDG_STATE_HOME:-$HOME/.local/state}/claude-window-title/<session_id>.done
```

so later prompts (and resume/reload) no-op. It captures the target up front — so switching windows before the async worker returns can't retarget the rename — then detaches `.claude-plugin/hooks/window-title-apply.sh`, which asks a small child `claude` (`--model haiku`) for a terse 1–4 word label, kebab-cases it, and applies it to the target. If the child model is unavailable it falls back to the first few words of the prompt.

| Terminal                                    | Target captured      | Applied with                                                                             |
| ------------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------- |
| tmux (`$TMUX` set; wins when nested in Rex) | the pane's window id | `tmux rename-window`                                                                     |
| Rex (`$REX_BLOCK` set)                      | the pane's block id  | `rex window rename` on the tab (Rex window) holding that block; the session is untouched |
| anything else                               | —                    | OSC 2 title escape to `/dev/tty`                                                         |

The sentinel is claimed synchronously and the model call is detached, so prompt submission is never delayed. The worker sets `HARNESS_WINDOW_TITLE_CHILD=1` on the child; `window-title.sh` and `capture.sh` both short-circuit on that flag, so the throwaway child session neither recurses nor pollutes the dialogue log.

`kebab_case` / `current_target` / `apply_title` are shared by both scripts via `.claude-plugin/hooks/window-title-lib.sh`.

**Debug:** launch Claude with `HARNESS_WINDOW_TITLE_DEBUG=1` to append derivation details to `…/claude-window-title/debug.log`.
