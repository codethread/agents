# `account-guard`

Runs an external `account-guard` command before every Pi tool call and blocks the call when the command denies it. The policy file passed to the command is chosen per call from the active provider, which stands for the account, or from the session cwd.

With no config file the extension registers nothing: no handler, no flag, no output.

## Config

Runtime config is global only:

```text
~/.pi/agent/extensions/account-guard/settings.json
```

Example:

```json
{
	"command": "~/.local/bin/account-guard",
	"providers": {
		"openai": "~/.config/account-guard/work.json",
		"openai-codex": "~/.config/account-guard/personal.json"
	},
	"cwd": [{ "path": "~/work", "policy": "~/.config/account-guard/work.json" }],
	"default": "~/.config/account-guard/personal.json"
}
```

`command` and `default` are required; `providers` and `cwd` default to empty. Every path must be absolute or start with `~/`.

For each tool call the extension takes the provider of the model active at that moment, so a mid-session model switch changes the policy for the next call:

1. If `providers` maps the provider, use that policy.
2. Otherwise use the first `cwd` rule whose `path` is the session cwd or contains it. Matching is lexical and does not resolve symlinks.
3. Otherwise use `default`.

The config is read once when Pi loads the extension. Restart Pi or `/reload` after changing it.

## The call to the command

```text
<command> --policy <policy file>
```

The event goes to stdin as JSON, in the shape of a Claude Code PreToolUse event:

```json
{ "cwd": "/session/cwd", "tool_name": "bash", "tool_input": { "command": "ls" } }
```

`tool_name` and `tool_input` are Pi's own, so tool names are lower case (`read`, `edit`, `write`, `bash`). For `interactive_shell` with `action: "send"`, the sent `text` is also passed as `tool_input.command`, since it runs in the shell.

## Outcomes

| Command result                          | Tool call                                              |
| --------------------------------------- | ------------------------------------------------------ |
| Exit 0                                  | Runs                                                   |
| Exit 2                                  | Blocked; the command's stderr is the reason            |
| Any other exit, or killed               | Blocked; the reason names the command, code and stderr |
| Cannot launch (missing, not executable) | Blocked; the reason names the command and the error    |
| Config file exists but is invalid       | Every tool call blocked with the parse error           |

An invalid config blocks rather than switching the guard off, because a config file means the guard was wanted.

## Debugging

When a config file exists, `pi --debug-account-guard` prints the settings path, the command, the current provider and cwd, and the policy that would be used, then exits. With an invalid config it prints the error.
