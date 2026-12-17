# Pi dialogue diagnostics

Inspect the current session's [Botlake Identity dialogue log](https://github.com/codethread/botlake/blob/main/plugins/identity/README.md#capture-dialogue-locally) at `${XDG_STATE_HOME:-$HOME/.local/state}/pi-dialogue/<session-id>.jsonl`:

- `pi --session <id> --debug-dialogue-capture` prints the path, event counts and ten most recent previews, then exits.
- `/debug-dialogue-capture` opens the same report in Pi's debug panel. It stays out of agent context unless you explicitly send it with `Ctrl+Enter`.

The extension only reads schema-v1 records with a Botlake evidence envelope. If there is no matching log or record, the report shows `Events: none`. Enable capture through Botlake Identity separately; the diagnostics do not create or update dialogue logs.
