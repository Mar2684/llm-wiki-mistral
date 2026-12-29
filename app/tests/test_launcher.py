from __future__ import annotations

import os
import shutil
import subprocess
import tempfile
import time
import unittest
from pathlib import Path
from urllib.error import URLError
from urllib.request import urlopen

APP_DIR = Path(__file__).resolve().parents[1]
ROOT = APP_DIR.parent
OPEN_NAME = "Ouvrir Second Brain.vbs"
CLOSE_NAME = "Fermer Second Brain.vbs"


def read_runtime(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        key, separator, value = line.partition("=")
        if separator:
            values[key] = value
    return values


def wait_for(predicate, timeout: float, message: str) -> None:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if predicate():
            return
        time.sleep(0.25)
    raise AssertionError(message)


class LauncherFileTests(unittest.TestCase):
    def test_launchers_are_hidden_portable_and_ignored_runtime_files(self) -> None:
        open_source = (APP_DIR / OPEN_NAME).read_text(encoding="utf-8")
        close_source = (APP_DIR / CLOSE_NAME).read_text(encoding="utf-8")
        self.assertIn("shell.Run command, 0, False", open_source)
        self.assertIn("shell.Run command, 0, False", (ROOT / OPEN_NAME).read_text(encoding="utf-8"))
        self.assertIn("taskkill.exe", close_source)
        self.assertIn("SECOND_BRAIN_NO_BROWSER", open_source)
        self.assertIn('LCase(fso.GetFileName(scriptDir)) = "app"', open_source)
        ignore = (APP_DIR / ".gitignore").read_text(encoding="utf-8")
        self.assertIn("data/server.ini", ignore)
        self.assertIn("data/server.log", ignore)


@unittest.skipUnless(os.name == "nt" and shutil.which("wscript"), "Windows Script Host est requis")
class LauncherWorkflowTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary = tempfile.TemporaryDirectory()
        self.root = Path(self.temporary.name) / "Portable Brain"
        (self.root / "wiki" / "concepts").mkdir(parents=True)
        (self.root / "raw").mkdir()
        shutil.copytree(
            APP_DIR,
            self.root / "app",
            ignore=shutil.ignore_patterns(
                "__pycache__", "*.pyc", "snapshot.js", "server.ini", "server.ini.tmp", "server.log", "tests"
            ),
        )
        for name in (OPEN_NAME, CLOSE_NAME):
            shutil.copy2(ROOT / name, self.root / name)
        (self.root / "wiki" / "index.md").write_text("# Index\n- [[Portable]]\n", encoding="utf-8")
        (self.root / "wiki" / "log.md").write_text("# Operation Log\n", encoding="utf-8")
        (self.root / "wiki" / "concepts" / "portable.md").write_text(
            "---\ntype: concept\ncreated: 2026-01-01\n---\n# Portable\n", encoding="utf-8"
        )
        self.env = os.environ.copy()
        self.env["SECOND_BRAIN_NO_BROWSER"] = "1"
        self.runtime_path = self.root / "app" / "data" / "server.ini"

    def tearDown(self) -> None:
        if self.runtime_path.exists():
            try:
                pid = read_runtime(self.runtime_path).get("pid", "")
                if pid.isdigit():
                    subprocess.run(
                        ["taskkill.exe", "/PID", pid, "/T", "/F"],
                        capture_output=True,
                        timeout=10,
                        check=False,
                    )
            finally:
                self.runtime_path.unlink(missing_ok=True)
        self.temporary.cleanup()

    def run_vbs(self, name: str) -> None:
        result = subprocess.run(
            ["wscript.exe", "//nologo", str(self.root / name)],
            env=self.env,
            capture_output=True,
            text=True,
            timeout=15,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_double_click_open_reuse_and_close_without_browser(self) -> None:
        self.run_vbs(OPEN_NAME)
        wait_for(self.runtime_path.exists, 45, "Le lanceur n’a pas créé server.ini")
        first = read_runtime(self.runtime_path)
        self.assertTrue(first["pid"].isdigit())
        self.assertEqual(Path(first["root"]).resolve(), self.root.resolve())
        with urlopen(first["url"], timeout=5) as response:
            self.assertEqual(response.status, 200)

        self.run_vbs(OPEN_NAME)
        time.sleep(1)
        second = read_runtime(self.runtime_path)
        self.assertEqual(second["pid"], first["pid"])
        self.assertEqual(second["url"], first["url"])

        self.run_vbs(CLOSE_NAME)

        def closed() -> bool:
            if self.runtime_path.exists():
                return False
            try:
                urlopen(first["url"], timeout=0.5).close()
                return False
            except (URLError, TimeoutError, OSError):
                return True

        wait_for(closed, 15, "Le serveur ou son fichier d’état est encore actif")


if __name__ == "__main__":
    unittest.main()
