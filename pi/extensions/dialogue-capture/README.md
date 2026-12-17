# `dialogue-capture`

Pi counterpart of the Claude harness plugin's dialogue-capture hooks. Appends stable schema-v1 records — user prompts, final assistant replies, file touches, session end — to:

```text
${XDG_STATE_HOME:-$HOME/.local/state}/pi-dialogue/<session-id>.jsonl
```

Prefer the dialogue log for Q&A extraction. The [harness plugin README](../../../plugins/harness/README.md) describes the shared schema, jq queries and Botlake Identity opt-in. On an opted-in host, Agents skips all Pi dialogue writes and Botlake Identity supplies the log at the same path. Both debug readers remain available.

## Agents event mapping

| Record        | Pi event             | Notes                                                                    |
| ------------- | -------------------- | ------------------------------------------------------------------------ |
| `prompt`      | `before_agent_start` | One per user prompt; `prompt_id` is a fresh UUID reused by later records |
| `reply`       | `agent_end`          | Text of the last assistant message only; mid-turn preamble is excluded   |
| `file`        | `tool_result`        | Successful `read`/`edit`/`write`, normalized to `Read`/`Edit`/`Write`    |
| `session_end` | `session_shutdown`   | `reason`: `quit`, `reload`, `new`, `resume`, `fork`                      |

Envelope fields match the Claude schema, including `model` (`provider/id`) and `thinking_level` from Pi's active model/thinking settings.

## Divergences from the Claude capture

- `prompt` text is captured after skill/template expansion (Pi has no pre-expansion prompt event that fires in all modes); Claude logs the raw submission.
- Runs started by custom extension messages produce no `prompt` record. Their replies and file touches have `prompt_id: null`, rather than inheriting the preceding user prompt's ID.
- Extension `/commands` never reach the agent, so they produce no `prompt` record.

## Debugging

- **Flag:** `--debug-dialogue-capture` — print the current session's log path and captured events, then exit.
- **Command:** `/debug-dialogue-capture` — same report in the shared debug panel (hidden from the agent; `Ctrl+Enter` sends it).

## Implementation layout

- `index.ts` — extension entrypoint; event wiring, JSONL writes, debug flag/command
- `capture.ts` — schema types and pure record-building/report helpers
- `capture.test.ts` — unit tests for the helpers
- `index.test.ts` — event-wiring regression tests for user/custom run correlation
