import type { Register } from "claude-code";

// Renders with mermaid-cli (run by bunx) to a PNG cached by content hash, then prints the PNG's pixel size
// (IHDR) so the Image can keep its aspect ratio. Runs from `/` so a project's mise `enable_tools` can't hide
// the global bun. Any failure falls back to the normal code block.
// The hook never installs Chromium (PUPPETEER_SKIP_DOWNLOAD): when puppeteer can't find the browser the script
// exits NO_BROWSER and the hook warns once with INSTALL_BROWSER for the person to run.
const CACHE = "/tmp/claude/mermaid-kitty";
// useMaxWidth off: render at natural size (mmdc otherwise squeezes into an 800px page); the mod scales to fit.
const CONFIG = '{"flowchart":{"useMaxWidth":false},"sequence":{"useMaxWidth":false}}';
const NO_BROWSER = 3;
const INSTALL_BROWSER = "bunx puppeteer browsers install chrome-headless-shell";
const SCRIPT = `
[ -s "$1" ] || {
  mkdir -p "$(dirname "$1")" && printf '%s' '${CONFIG}' > "$1.json" || exit 1
  err=$(PUPPETEER_SKIP_DOWNLOAD=1 bunx -p @mermaid-js/mermaid-cli@12.2.0 mmdc -i - -o "$1" -c "$1.json" -t dark -b transparent -s 2 -q 2>&1) || {
    case "$err" in *"Could not find"*) exit ${NO_BROWSER};; esac
    printf '%s\n' "$err" >&2; exit 1
  }
}
od -An -j16 -N8 -tu1 "$1" | awk '{print $1*16777216+$2*65536+$3*256+$4, $5*16777216+$6*65536+$7*256+$8}'`;

const SCALE = 2; // mmdc -s
const PX_PER_COLUMN = 8; // CSS px per terminal cell; cells are ~twice as tall as wide
const hash = (s: string) =>
	[...s]
		.reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7)
		.toString(16)
		.replace("-", "n");

export const register: Register = (on) => {
	let isWarned = false;
	on(
		"ui.render",
		{ component: "CodeBlock", props: { language: "mermaid" } },
		async ($, e, next) => {
			if (e.surface !== "terminal" || !e.props.isClosed) return next(e);
			const { Image } = $.ui.resolve(e);
			const file = `${CACHE}/${hash(CONFIG + e.props.source)}.png`;
			const out = await $.process
				.run(["sh", "-c", SCRIPT, "sh", file], {
					stdin: e.props.source,
					timeoutMs: 25_000,
					cwd: "/",
				})
				.catch(() => undefined);
			if (out?.exitCode === NO_BROWSER && !isWarned) {
				isWarned = true;
				$.ui.toast(
					`mermaid-kitty: Chromium for mermaid-cli is not installed. Run: ${INSTALL_BROWSER}`,
					{ timeoutMs: 20_000 },
				);
			}
			const [pxW = 0, pxH = 0] =
				out?.exitCode === 0 ? out.stdout.trim().split(" ").map(Number) : [];
			if (!pxW || !pxH) return next(e);

			const maxColumns = Math.min(255, (e.viewport?.columns ?? 100) - 2);
			const maxRows = Math.min(255, Math.max(10, (e.viewport?.rows ?? 50) - 4));
			let columns = Math.min(maxColumns, Math.ceil(pxW / SCALE / PX_PER_COLUMN));
			let rows = Math.ceil((columns * pxH) / pxW / 2);
			if (rows > maxRows)
				[rows, columns] = [maxRows, Math.max(1, Math.round((maxRows * 2 * pxW) / pxH))];
			return (
				<Image
					source={{ file, format: "png" }}
					columns={columns}
					rows={rows}
					alt={`mermaid diagram (${file})`}
				/>
			);
		},
	);
};
