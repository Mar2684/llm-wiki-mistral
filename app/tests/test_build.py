from __future__ import annotations

import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

APP_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(APP_DIR))

import build  # noqa: E402


class SecondBrainFixture(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary = tempfile.TemporaryDirectory()
        self.base = Path(self.temporary.name)
        self.root = self.base / "AlphaBrain"
        self.make_wiki(self.root)

    def tearDown(self) -> None:
        self.temporary.cleanup()

    @staticmethod
    def make_wiki(root: Path) -> None:
        for folder in ("concepts", "entities", "sources", "synthesis"):
            (root / "wiki" / folder).mkdir(parents=True, exist_ok=True)
        (root / "app" / "data").mkdir(parents=True, exist_ok=True)
        (root / "raw").mkdir(exist_ok=True)

    @staticmethod
    def write(root: Path, relative: str, content: str) -> Path:
        path = root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
        return path

    def snapshot(self, root: Path | None = None) -> dict:
        return build.build_snapshot(root or self.root, commit_limit=5)


class WikiCompilationTests(SecondBrainFixture):
    def test_empty_wiki_is_explicit_and_git_unavailable(self) -> None:
        (self.root / "wiki" / "index.md").write_text("# Index\n", encoding="utf-8")
        (self.root / "wiki" / "log.md").write_text("# Log\n", encoding="utf-8")
        snapshot = self.snapshot()
        self.assertEqual(snapshot["project"]["name"], "AlphaBrain")
        self.assertEqual(snapshot["wiki"]["pages"], [])
        self.assertIsNone(snapshot["wiki"]["stats"]["healthScore"])
        self.assertFalse(snapshot["git"]["available"])
        self.assertEqual(snapshot["wiki"]["operations"], [])

    def test_frontmatter_wikilinks_index_log_and_health(self) -> None:
        self.write(self.root, "wiki/sources/source-a.md", """---
type: source
created: 2026-01-01
source: raw/a.md
---
# Source A
## Summary
Une source de test.
""")
        self.write(self.root, "wiki/concepts/concept-a.md", """---
type: concept
created: 2026-01-02
sources:
  - [[Source A]]
related:
  - [[Concept B]]
---
# Concept A
## Definition
Un concept utile avec [[Source A]].
## Relationships
- [[Concept B]]
- [[Missing Page]]
""")
        self.write(self.root, "wiki/concepts/concept-b.md", """---
type: concept
created: 2026-01-03
---
# Concept B
## Definition
Un concept relié.
""")
        self.write(self.root, "wiki/concepts/concept-c.md", """---
type: concept
created: 2026-01-03
---
# Concept C
## Definition
Une idée isolée.
""")
        self.write(self.root, "wiki/synthesis/synthesis-a.md", """---
type: synthesis
created: 2026-01-04
sources: [[Source A]]
---
# Synthesis A
## Overview
Combine [[Concept A]].
""")
        self.write(self.root, "wiki/index.md", """# Index
- [[Source A]]
- [[Concept A]]
- [[Synthesis A]]
""")
        self.write(self.root, "wiki/log.md", """# Operation Log
## [2026-01-04] INGEST | Add source
- **Type**: INGEST
- **Details**: Added [[Source A]]
- **Pages affected**: [[Source A]], [[Concept A]]
## [YYYY-MM-DD] Operation | Template
- **Type**: INGEST | QUERY | LINT
""")
        raw = self.write(self.root, "raw/immutable.txt", "ne pas modifier")
        before = raw.read_bytes()

        snapshot = self.snapshot()
        wiki = snapshot["wiki"]
        self.assertEqual(wiki["stats"]["pages"], 5)
        self.assertEqual(wiki["stats"]["operations"], 1)
        self.assertEqual(wiki["operations"][0]["pages"], ["sources/source-a", "concepts/concept-a"])
        edge_keys = {(edge["from"], edge["to"], edge["kind"]) for edge in wiki["edges"]}
        self.assertIn(("sources/source-a", "concepts/concept-a", "citation"), edge_keys)
        self.assertIn(("concepts/concept-a", "concepts/concept-b", "relation"), edge_keys)
        self.assertIn(("concepts/concept-a", "synthesis/synthesis-a", "synthesis"), edge_keys)
        kinds = {issue["kind"] for issue in wiki["issues"]}
        self.assertIn("broken-link", kinds)
        self.assertIn("orphan", kinds)
        self.assertIn("missing-source", kinds)
        self.assertIn("not-indexed", kinds)
        self.assertLess(wiki["stats"]["healthScore"], 100)
        self.assertEqual(raw.read_bytes(), before)

    def test_only_explicit_contradictions_are_reported(self) -> None:
        for name in ("a", "b"):
            self.write(self.root, f"wiki/concepts/{name}.md", f"""---
type: concept
created: 2026-01-01
---
# Concept {name.upper()}
""")
        self.write(self.root, "wiki/concepts/a.md", """---
type: concept
created: 2026-01-01
---
# Concept A
- Contradiction : [[Concept B]]
""")
        snapshot = self.snapshot()
        contradictions = [issue for issue in snapshot["wiki"]["issues"] if issue["kind"] == "contradiction"]
        self.assertEqual(len(contradictions), 1)
        self.assertTrue(any(edge["kind"] == "contradiction" for edge in snapshot["wiki"]["edges"]))

    def test_ambiguous_stem_is_not_arbitrarily_resolved(self) -> None:
        self.write(self.root, "wiki/concepts/shared.md", "# Concept shared\n")
        self.write(self.root, "wiki/entities/shared.md", "# Entity shared\n")
        self.write(self.root, "wiki/concepts/main.md", "# Main\n- [[shared]]\n")
        snapshot = self.snapshot()
        self.assertTrue(any(issue["kind"] == "ambiguous-link" for issue in snapshot["wiki"]["issues"]))

    def test_relative_wikilink_resolves_from_page_folder(self) -> None:
        self.write(self.root, "wiki/sources/source-a.md", "# Source A\n")
        self.write(self.root, "wiki/concepts/nested/a.md", "# A\n- [[../../sources/source-a]]\n")
        snapshot = self.snapshot()
        self.assertFalse(any(issue["kind"] == "broken-link" for issue in snapshot["wiki"]["issues"]))
        self.assertTrue(any(edge["kind"] == "citation" for edge in snapshot["wiki"]["edges"]))

    def test_dotted_stems_and_embeds_resolve_consistently(self) -> None:
        self.write(self.root, "wiki/concepts/foo.md", "# Foo\n")
        self.write(self.root, "wiki/concepts/foo.bar.md", "# Foo Bar\n")
        self.write(self.root, "wiki/concepts/main.md", "# Main\n- [[foo]]\n- [[foo.bar]]\n- ![[foo.bar]]\n")
        resolver = build.PageResolver(build.load_pages(self.root))
        self.assertEqual(resolver.resolve("foo")[0], "concepts/foo")
        self.assertEqual(resolver.resolve("foo.bar")[0], "concepts/foo.bar")
        snapshot = self.snapshot()
        self.assertFalse(any(issue["kind"] in {"broken-link", "ambiguous-link"} for issue in snapshot["wiki"]["issues"]))
        targets = {edge["to"] for edge in snapshot["wiki"]["edges"] if edge["from"] == "concepts/main"}
        self.assertEqual(targets, {"concepts/foo", "concepts/foo.bar"})

    def test_indentless_yaml_list_and_custom_type_are_handled(self) -> None:
        self.write(self.root, "wiki/sources/source-a.md", "---\ntype: source\ncreated: 2026-01-01\n---\n# Source A\n")
        self.write(self.root, "wiki/concepts/custom.md", """---
type: custom
created: 2026-01-01
sources:
- [[Source A]]
---
# Custom
""")
        snapshot = self.snapshot()
        page = next(page for page in snapshot["wiki"]["pages"] if page["id"] == "concepts/custom")
        self.assertEqual(page["type"], "unknown")
        self.assertTrue(any(issue["kind"] == "missing-metadata" and issue["pageId"] == page["id"] for issue in snapshot["wiki"]["issues"]))
        self.assertTrue(any(
            edge["from"] == "sources/source-a" and edge["to"] == page["id"] and edge["kind"] == "citation"
            for edge in snapshot["wiki"]["edges"]
        ))

    def test_two_second_brains_are_isolated(self) -> None:
        other = self.base / "BetaBrain"
        self.make_wiki(other)
        self.write(self.root, "wiki/concepts/alpha.md", "# Alpha only\n")
        self.write(other, "wiki/concepts/beta.md", "# Beta only\n")
        alpha = self.snapshot()
        beta = self.snapshot(other)
        self.assertEqual([page["title"] for page in alpha["wiki"]["pages"]], ["Alpha only"])
        self.assertEqual([page["title"] for page in beta["wiki"]["pages"]], ["Beta only"])
        self.assertNotEqual(alpha["project"]["name"], beta["project"]["name"])

    def test_snapshot_escapes_script_closing_tags(self) -> None:
        snapshot = self.snapshot()
        snapshot["wiki"]["pages"] = [{"content": "</script><script>alert(1)</script>\u2028"}]
        serialized = build.serialize_snapshot(snapshot)
        self.assertNotIn("</script>", serialized)
        self.assertIn("<\\/script>", serialized)
        output = self.root / "app" / "data" / "snapshot.js"
        build.write_snapshot(snapshot, output)
        self.assertTrue(output.is_file())
        self.assertFalse(output.with_name("snapshot.js.tmp").exists())


@unittest.skipUnless(shutil.which("git"), "Git est requis pour ce test")
class GitCompilationTests(SecondBrainFixture):
    def run_git(self, root: Path, *args: str) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            ["git", "-C", str(root), *args],
            check=True,
            capture_output=True,
            text=True,
            encoding="utf-8",
        )

    def test_real_repository_status_and_root_commit(self) -> None:
        self.run_git(self.root, "init", "-b", "main")
        self.run_git(self.root, "config", "user.name", "Test User")
        self.run_git(self.root, "config", "user.email", "test@example.invalid")
        page = self.write(self.root, "wiki/concepts/a.md", "# A\n\nContenu initial.\n")
        raw = self.write(self.root, "raw/secret.txt", "Source immutable\n")
        self.run_git(self.root, "add", "wiki/concepts/a.md", "raw/secret.txt")
        self.run_git(self.root, "commit", "-m", "feat: add concept")

        snapshot = self.snapshot()
        git = snapshot["git"]
        self.assertTrue(git["available"], git["reason"])
        self.assertEqual(git["branch"], "main")
        self.assertEqual(git["status"], "clean")
        self.assertEqual(len(git["commits"]), 1)
        self.assertEqual(git["commits"][0]["type"], "feat")
        self.assertEqual([file["path"] for file in git["commits"][0]["files"]], ["wiki/concepts/a.md"])
        self.assertGreater(git["commits"][0]["additions"], 0)
        self.assertIn("hors raw/", git["scope"])

        raw.write_text("Modification qui ne doit pas apparaître\n", encoding="utf-8")
        raw_only = self.snapshot()["git"]
        self.assertEqual(raw_only["status"], "clean")
        self.assertEqual(raw_only["changed"], 0)
        self.assertFalse(any("raw/" in change["path"] for change in raw_only["changes"]))

        page.write_text("# A\n\nContenu modifié.\n", encoding="utf-8")
        changed = self.snapshot()["git"]
        self.assertEqual(changed["status"], "modified")
        self.assertGreaterEqual(changed["changed"], 1)
        self.assertTrue(any(change["path"] == "wiki/concepts/a.md" for change in changed["changes"]))

    def test_late_git_error_does_not_block_wiki_snapshot(self) -> None:
        self.run_git(self.root, "init", "-b", "main")
        self.write(self.root, "wiki/concepts/a.md", "# A\n")
        original_run_git = build.run_git

        def fail_status(root: Path, args: list[str], timeout: int = 15) -> subprocess.CompletedProcess[str]:
            if args and args[0] == "status":
                raise OSError("index verrouillé")
            return original_run_git(root, args, timeout)

        with mock.patch("build.run_git", side_effect=fail_status):
            snapshot = self.snapshot()
        self.assertEqual(len(snapshot["wiki"]["pages"]), 1)
        self.assertFalse(snapshot["git"]["available"])
        self.assertIn("index verrouillé", snapshot["git"]["reason"])

    def test_merge_commit_uses_first_parent_diff(self) -> None:
        self.run_git(self.root, "init", "-b", "main")
        self.run_git(self.root, "config", "user.name", "Test User")
        self.run_git(self.root, "config", "user.email", "test@example.invalid")
        page = self.write(self.root, "wiki/concepts/a.md", "# A\n\nBase\n")
        self.run_git(self.root, "add", "wiki/concepts/a.md")
        self.run_git(self.root, "commit", "-m", "chore: base")
        self.run_git(self.root, "checkout", "-b", "feature")
        page.write_text("# A\n\nFeature\n", encoding="utf-8")
        self.run_git(self.root, "commit", "-am", "feat: feature")
        self.run_git(self.root, "checkout", "main")
        self.write(self.root, "wiki/concepts/b.md", "# B\n\nMain\n")
        self.run_git(self.root, "add", "wiki/concepts/b.md")
        self.run_git(self.root, "commit", "-m", "feat: main")
        self.run_git(self.root, "merge", "--no-ff", "feature", "-m", "merge: feature")

        snapshot = self.snapshot()
        merge = next(commit for commit in snapshot["git"]["commits"] if commit["message"] == "merge: feature")
        self.assertEqual([file["path"] for file in merge["files"]], ["wiki/concepts/a.md"])
        self.assertGreater(merge["additions"], 0)

    def test_parent_repository_is_rejected_for_project_isolation(self) -> None:
        parent = self.base / "parent"
        child = parent / "child"
        self.make_wiki(child)
        self.run_git(parent, "init", "-b", "main")
        snapshot = self.snapshot(child)
        self.assertFalse(snapshot["git"]["available"])
        self.assertIn("racine de son propre dépôt", snapshot["git"]["reason"])


if __name__ == "__main__":
    unittest.main()
