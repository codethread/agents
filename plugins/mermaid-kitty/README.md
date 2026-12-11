# mermaid-kitty

A Claude Code mod that replaces each closed ` ```mermaid ` block in an assistant reply with an inline image, drawn through the kitty graphics protocol.

## How it works

One `ui.render` hook on the terminal's `CodeBlock` site runs a short shell script for each closed mermaid fence:

1. `bunx` runs `@mermaid-js/mermaid-cli@12.2.0` (headless Chromium, installed separately), which renders the source to a PNG with the dark theme and a transparent background, at natural size (`useMaxWidth: false`).
2. The PNG is cached at `/tmp/claude/mermaid-kitty/<hash>.png`, keyed by the source, so redraws skip Chromium.
3. The script prints the PNG's pixel size from its header. The hook sizes an `Image` to fit the viewport's width and height, assuming 8×16 px cells.

Any failure (missing `bun`, a parse error, a timeout, or a cold first run past the render budget) falls back to the normal code block.

The hook never installs Chromium. If puppeteer can't find it, the hook shows one toast per session with the command to run, and the block stays as code until you do.

## Requirements

- `bun` on `PATH`. The script runs from `/`, so a project's mise `enable_tools` cannot hide the global install.
- A terminal Claude Code draws images in: kitty, Ghostty or iTerm2 3.5+. For other kitty-graphics terminals such as Rex, set `CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1`.
- A local terminal. The terminal reads the PNG from disk, so images do not show over ssh.

- Puppeteer's `chrome-headless-shell`, installed once by you:

  ```sh
  bunx puppeteer browsers install chrome-headless-shell
  ```

The first run downloads mermaid-cli (about 50 s with a cold cache). Later renders take about 0.5 s.

## Install

```text
/plugin install mermaid-kitty@agents
```

## Develop

```sh
claude plugin validate plugins/mermaid-kitty
claude plugin test plugins/mermaid-kitty
```
