from __future__ import annotations

import re
import unittest
from html.parser import HTMLParser
from pathlib import Path

APP_DIR = Path(__file__).resolve().parents[1]
ROOT = APP_DIR.parent
HTML_FILES = [
    APP_DIR / "index.html",
    APP_DIR / "provenance.html",
    APP_DIR / "sante.html",
    APP_DIR / "chronologie.html",
    APP_DIR / "git.html",
    APP_DIR / "cadrage" / "proofs" / "maquettes.html",
]
MARKDOWN_FILES = [
    ROOT / "README.md",
    APP_DIR / "README.md",
    APP_DIR / "data" / "README.md",
    *sorted((APP_DIR / "cadrage").glob("*.md")),
    *sorted((APP_DIR / "cadrage" / "proofs").glob("*.md")),
]


class ReferenceParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.references: list[str] = []
        self.scripts: list[str] = []
        self.iframes: list[str] = []
        self.body_attributes: dict[str, str] = {}

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        if tag == "body":
            self.body_attributes = {key: value or "" for key, value in attrs}
        for attribute in ("src", "href"):
            value = values.get(attribute)
            if value:
                self.references.append(value)
        if tag == "script" and values.get("src"):
            self.scripts.append(values["src"] or "")
        if tag == "iframe" and values.get("src"):
            self.iframes.append(values["src"] or "")


def is_local(reference: str) -> bool:
    return bool(reference) and not reference.startswith(("#", "http://", "https://", "mailto:", "data:"))


class StaticApplicationTests(unittest.TestCase):
    def test_html_references_scripts_and_views(self) -> None:
        expected_views = {
            "index.html": "global",
            "provenance.html": "provenance",
            "sante.html": "health",
            "chronologie.html": "timeline",
            "git.html": "git",
        }
        for html_path in HTML_FILES:
            with self.subTest(file=html_path.relative_to(ROOT).as_posix()):
                parser = ReferenceParser()
                parser.feed(html_path.read_text(encoding="utf-8"))
                for reference in parser.references:
                    if not is_local(reference):
                        continue
                    target = (html_path.parent / reference.split("#", 1)[0]).resolve()
                    self.assertTrue(target.exists(), f"Référence absente : {reference} dans {html_path}")
                if html_path.name in expected_views:
                    self.assertEqual(parser.body_attributes.get("data-view"), expected_views[html_path.name])
                    self.assertEqual(parser.scripts[:3], ["data/snapshot.js", "assets/core.js", "assets/app.js"])
                    self.assertIn("data-sidebar", html_path.read_text(encoding="utf-8"))
                if html_path.name == "git.html":
                    self.assertEqual(parser.scripts[-1], "assets/git.js")
                if html_path.name == "maquettes.html":
                    self.assertEqual(len(parser.iframes), 5)

    def test_navigation_contains_all_five_views(self) -> None:
        source = (APP_DIR / "assets" / "app.js").read_text(encoding="utf-8")
        for filename in ("index.html", "provenance.html", "sante.html", "chronologie.html", "git.html"):
            self.assertIn(f"href: '{filename}'", source)

    def test_no_frontend_network_api_or_demo_constants(self) -> None:
        for path in (APP_DIR / "assets").glob("*.js"):
            source = path.read_text(encoding="utf-8")
            self.assertNotIn("fetch(", source)
            self.assertNotIn("XMLHttpRequest", source)
            self.assertNotIn("WebSocket", source)
        for path in HTML_FILES[:5]:
            source = path.read_text(encoding="utf-8")
            self.assertNotIn("DONNÉES DE DÉMONSTRATION", source)
            self.assertNotIn("Snapshot fictif", source)
            self.assertNotIn("a81f4c2", source)

    def test_markdown_links_resolve(self) -> None:
        link_pattern = re.compile(r"(?<!!)\[[^\]]*\]\(([^)]+)\)")
        for markdown_path in MARKDOWN_FILES:
            text = markdown_path.read_text(encoding="utf-8")
            for reference in link_pattern.findall(text):
                reference = reference.strip().split(" ", 1)[0].strip("<>")
                if not is_local(reference):
                    continue
                target = (markdown_path.parent / reference.split("#", 1)[0]).resolve()
                with self.subTest(file=markdown_path.relative_to(ROOT).as_posix(), link=reference):
                    self.assertTrue(target.exists(), f"Lien Markdown absent : {reference}")

    def test_css_braces_are_balanced(self) -> None:
        source = (APP_DIR / "assets" / "styles.css").read_text(encoding="utf-8")
        source = re.sub(r"/\*.*?\*/", "", source, flags=re.DOTALL)
        source = re.sub(r'"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'', "", source)
        depth = 0
        for character in source:
            if character == "{":
                depth += 1
            elif character == "}":
                depth -= 1
            self.assertGreaterEqual(depth, 0, "Accolade CSS fermante sans ouvrante")
        self.assertEqual(depth, 0, "Accolades CSS non équilibrées")


if __name__ == "__main__":
    unittest.main()
