"""Diagram status parsing and browser selection; no browser or network needed."""
import os
import unittest
from pathlib import Path
from unittest import mock

import diagram_check
from diagram_check import Unverified, diagram_failures, find_browser, has_diagrams

TEMPLATE = (Path(__file__).resolve().parent / "template.html").read_text()


def dom(state: str | None, body: str) -> str:
    attribute = f' data-diagrams="{state}"' if state else ""
    return f"<html lang=\"en\"{attribute}><head></head><body>{body}</body></html>"


class DiagramStatusTests(unittest.TestCase):
    def test_rendered_page_has_no_failures(self):
        self.assertEqual(diagram_failures(dom("ok", '<pre class="mermaid" data-processed="true"><svg></svg></pre>')), [])

    def test_failures_are_numbered_per_kind_with_unescaped_messages(self):
        body = (
            '<div class="diagram-wrapper"><pre class="mermaid"><svg></svg></pre></div>'
            '<pre class="graphviz" data-diagram-error="syntax error in line 1 near \';\'"></pre>'
            '<pre class="mermaid" data-diagram-error="Parse error on line 2:&#10;A --&gt; &amp;"></pre>'
            "<script>const fake = '<pre class=\"mermaid\" data-diagram-error=\"x\">';</script>"
        )
        self.assertEqual(diagram_failures(dom("error", body)), [
            "graphviz diagram 1: syntax error in line 1 near ';'",
            "mermaid diagram 2: Parse error on line 2:\nA --> &",
        ])

    def test_mermaid_expected_token_list_is_reduced_to_the_token_it_got(self):
        error = "Parse error on line 8:&#10;...a; b&#10;---^&#10;Expecting 'SOLID_ARROW', 'DOTTED_ARROW', got 'NEWLINE'"
        self.assertEqual(diagram_failures(dom("error", f'<pre class="mermaid" data-diagram-error="{error}"></pre>')),
                         ["mermaid diagram 1: Parse error on line 8:\n...a; b\n---^\ngot 'NEWLINE'"])

    def test_unsettled_or_unreported_pages_are_unverified_not_failed(self):
        for state, reason in [("pending", "still rendering"), ("unavailable", "CDN"), (None, "did not report"),
                              ("error", "without marking")]:
            with self.subTest(state=state), self.assertRaisesRegex(Unverified, reason):
                diagram_failures(dom(state, '<pre class="mermaid"></pre>'))


class DiagramDetectionTests(unittest.TestCase):
    def test_only_authored_diagram_blocks_trigger_a_check(self):
        self.assertFalse(has_diagrams(TEMPLATE.replace("{{BODY}}", "<p>plain</p>")))
        self.assertFalse(has_diagrams('<pre><code class="language-mermaid">flowchart LR</code></pre>'))
        for block in ['<pre class="mermaid">', "<pre class='graphviz'>", '<pre class="no-wrap mermaid">']:
            with self.subTest(block=block):
                self.assertTrue(has_diagrams(TEMPLATE.replace("{{BODY}}", block)))


class BrowserSelectionTests(unittest.TestCase):
    def select(self, installed: set[str], on_path: dict[str, str]) -> str | None:
        with mock.patch.object(diagram_check.shutil, "which", side_effect=on_path.get), \
                mock.patch.object(diagram_check.os, "access", side_effect=lambda path, _: path in installed):
            return find_browser()

    def test_chrome_is_preferred_over_chromium(self):
        chrome, chromium = diagram_check.BROWSERS[0], diagram_check.BROWSERS[3]
        self.assertEqual(self.select({chrome, chromium}, {}), chrome)
        self.assertEqual(self.select({chromium, "/usr/bin/google-chrome"}, {"google-chrome": "/usr/bin/google-chrome"}),
                         "/usr/bin/google-chrome")

    def test_chromium_is_the_fallback(self):
        self.assertEqual(self.select({diagram_check.BROWSERS[3]}, {}), diagram_check.BROWSERS[3])
        self.assertEqual(self.select({"/usr/bin/chromium"}, {"chromium": "/usr/bin/chromium"}), "/usr/bin/chromium")

    def test_missing_browser_leaves_the_page_unverified(self):
        with mock.patch.object(diagram_check, "find_browser", return_value=None), \
                self.assertRaisesRegex(Unverified, "neither Google Chrome nor Chromium"):
            diagram_check.check("http://127.0.0.1:8765/documents/example")


if __name__ == "__main__":
    unittest.main()
