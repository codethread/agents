#!/usr/bin/env python3
"""Verify that a published page's Mermaid and Graphviz diagrams render, using headless Chrome or Chromium.

The template reports its result on <html data-diagrams> and marks each failed
<pre> with data-diagram-error. This module loads the page in a headless browser,
dumps the rendered DOM and reads those markers. It needs no packages; a missing
browser or unreachable CDN leaves the page unverified rather than failed.

Usage: diagram_check.py <url>
"""

from __future__ import annotations

import os
import re
import select
import shutil
import subprocess
import sys
import tempfile
import time
from html.parser import HTMLParser

# Google Chrome first, Chromium as the fallback.
BROWSERS = (
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "google-chrome",
    "google-chrome-stable",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "chromium",
    "chromium-browser",
)
DIAGRAM_KINDS = ("mermaid", "graphviz")
DIAGRAM_BLOCK = re.compile(r"""<pre\b[^>]*\bclass\s*=\s*["'][^"']*\b(?:mermaid|graphviz)\b""", re.IGNORECASE)
# Mermaid lists every acceptable token; the caret line and the token it got are what matter.
EXPECTED_TOKENS = re.compile(r"Expecting .*?, got ('[^']*')", re.DOTALL)
VIRTUAL_TIME_BUDGET_MS = 30_000
TIMEOUT_SECONDS = 60


class Unverified(Exception):
    """The page could not be checked; its diagrams may or may not render."""


def has_diagrams(source: str) -> bool:
    return DIAGRAM_BLOCK.search(source) is not None


def find_browser() -> str | None:
    for candidate in BROWSERS:
        path = candidate if os.path.isabs(candidate) else shutil.which(candidate)
        if path and os.access(path, os.X_OK):
            return path
    return None


class _DiagramStatus(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.state: str | None = None
        self.counts = dict.fromkeys(DIAGRAM_KINDS, 0)
        self.failures: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attributes = dict(attrs)
        if tag == "html":
            self.state = attributes.get("data-diagrams")
        if tag != "pre":
            return
        classes = (attributes.get("class") or "").split()
        kind = next((kind for kind in DIAGRAM_KINDS if kind in classes), None)
        if kind is None:
            return
        self.counts[kind] += 1
        error = attributes.get("data-diagram-error")
        if error is not None:
            message = EXPECTED_TOKENS.sub(r"got \1", error)
            self.failures.append(f"{kind} diagram {self.counts[kind]}: {message}")


def diagram_failures(dom: str) -> list[str]:
    """Return one message per failed diagram in a rendered DOM, numbered per diagram kind."""
    status = _DiagramStatus()
    status.feed(dom)
    status.close()
    if status.state == "pending":
        raise Unverified("diagrams were still rendering when the page was captured")
    if status.state == "unavailable":
        raise Unverified("the diagram renderer could not be loaded from the CDN")
    if status.state not in {"ok", "error"}:
        raise Unverified("the page did not report a diagram render status")
    if status.state == "error" and not status.failures:
        raise Unverified("the page reported a diagram error without marking a diagram")
    return status.failures


def _read_dom(process: subprocess.Popen[bytes], name: str) -> str:
    """Read the dumped DOM, returning once it is complete; some Chromium builds never exit after dumping."""
    assert process.stdout is not None
    fd = process.stdout.fileno()
    output = b""
    deadline = time.monotonic() + TIMEOUT_SECONDS
    while not output.rstrip().endswith(b"</html>"):
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise Unverified(f"{name} did not finish within {TIMEOUT_SECONDS}s")
        if not select.select([fd], [], [], remaining)[0]:
            continue
        chunk = os.read(fd, 65536)
        if not chunk:
            raise Unverified(f"{name} exited without a complete page (exit {process.wait()})")
        output += chunk
    return output.decode("utf-8", errors="replace")


def check(url: str) -> list[str]:
    """Render url in a headless browser and return its diagram failures; raise Unverified when unable."""
    browser = find_browser()
    if browser is None:
        raise Unverified("neither Google Chrome nor Chromium is installed")
    with tempfile.TemporaryDirectory(prefix="rich-response-chrome-", ignore_cleanup_errors=True) as profile:
        command = [
            browser,
            "--headless=new",
            "--disable-gpu",
            "--no-first-run",
            "--no-default-browser-check",
            f"--user-data-dir={profile}",
            f"--virtual-time-budget={VIRTUAL_TIME_BUDGET_MS}",
            "--dump-dom",
            url,
        ]
        process = subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
        try:
            dom = _read_dom(process, os.path.basename(browser))
        finally:
            process.terminate()
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait()
            process.stdout.close()
    return diagram_failures(dom)


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("usage: diagram_check.py <url>")
    try:
        failures = check(sys.argv[1])
    except Unverified as reason:
        print(f"diagrams unverified: {reason}", file=sys.stderr)
        raise SystemExit(2) from reason
    for failure in failures:
        print(failure, file=sys.stderr)
    if failures:
        raise SystemExit(1)
    print("diagrams rendered", file=sys.stderr)


if __name__ == "__main__":
    main()
