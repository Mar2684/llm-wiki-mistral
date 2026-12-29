from __future__ import annotations

import queue
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

APP_DIR = Path(__file__).resolve().parents[1]


def read_runtime(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        key, separator, value = line.partition("=")
        if separator:
            values[key] = value
    return values


class RunningInstance:
    def __init__(self, root: Path) -> None:
        self.root = root
        self.process = subprocess.Popen(
            [sys.executable, "-u", str(root / "app" / "serve.py"), "--no-browser", "--port", "0", "--commits", "2"],
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            encoding="utf-8",
        )
        self.lines: queue.Queue[str] = queue.Queue()
        self.output: list[str] = []
        self.thread = threading.Thread(target=self._read_output, daemon=True)
        self.thread.start()
        self.url = self._wait_for_url()

    def _read_output(self) -> None:
        assert self.process.stdout is not None
        for line in self.process.stdout:
            self.output.append(line)
            self.lines.put(line)

    def _wait_for_url(self) -> str:
        deadline = time.monotonic() + 20
        while time.monotonic() < deadline:
            if self.process.poll() is not None:
                break
            try:
                line = self.lines.get(timeout=0.25)
            except queue.Empty:
                continue
            if line.startswith("Application : "):
                return line.split(" : ", 1)[1].strip()
        raise AssertionError(f"Serveur non démarré pour {self.root.name}:\n{''.join(self.output)}")

    def stop(self) -> None:
        if self.process.poll() is None:
            self.process.terminate()
            try:
                self.process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                self.process.kill()
                self.process.wait(timeout=5)
        self.thread.join(timeout=1)
        if self.process.stdout is not None:
            self.process.stdout.close()


class ServerIsolationTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary = tempfile.TemporaryDirectory()
        self.base = Path(self.temporary.name)
        self.instances: list[RunningInstance] = []

    def tearDown(self) -> None:
        for instance in self.instances:
            instance.stop()
        self.temporary.cleanup()

    def make_project(self, name: str, title: str) -> Path:
        root = self.base / name
        (root / "wiki" / "concepts").mkdir(parents=True)
        (root / "raw").mkdir()
        shutil.copytree(
            APP_DIR,
            root / "app",
            ignore=shutil.ignore_patterns("__pycache__", "*.pyc", "snapshot.js", "tests"),
        )
        (root / "wiki" / "index.md").write_text(f"# Index\n- [[{title}]]\n", encoding="utf-8")
        (root / "wiki" / "log.md").write_text("# Operation Log\n", encoding="utf-8")
        (root / "wiki" / "concepts" / f"{name}.md").write_text(
            f"---\ntype: concept\ncreated: 2026-01-01\n---\n# {title}\n\nContenu propre à {name}.\n",
            encoding="utf-8",
        )
        (root / "raw" / "secret.txt").write_text("ne pas exposer", encoding="utf-8")
        return root

    def test_two_real_servers_are_isolated_and_expose_only_app(self) -> None:
        alpha = self.make_project("AlphaBrain", "Alpha unique")
        beta = self.make_project("BetaBrain", "Beta unique")
        first = RunningInstance(alpha)
        self.instances.append(first)
        second = RunningInstance(beta)
        self.instances.append(second)

        self.assertNotEqual(first.url, second.url)
        for instance, expected, absent in (
            (first, "AlphaBrain", "BetaBrain"),
            (second, "BetaBrain", "AlphaBrain"),
        ):
            with urlopen(instance.url, timeout=5) as response:
                self.assertEqual(response.status, 200)
                self.assertEqual(response.headers["X-Content-Type-Options"], "nosniff")
                self.assertIn("connect-src 'none'", response.headers["Content-Security-Policy"])
                html = response.read().decode("utf-8")
                self.assertIn('data-view="global"', html)
                self.assertIn("assets/core.js", html)
            snapshot_url = instance.url.replace("index.html", "data/snapshot.js")
            with urlopen(snapshot_url, timeout=5) as response:
                snapshot = response.read().decode("utf-8")
                self.assertIn(f'"name":"{expected}"', snapshot)
                self.assertNotIn(f'"name":"{absent}"', snapshot)
            runtime = read_runtime(instance.root / "app" / "data" / "server.ini")
            self.assertEqual(int(runtime["pid"]), instance.process.pid)
            self.assertEqual(runtime["url"], instance.url)
            self.assertEqual(Path(runtime["root"]).resolve(), instance.root.resolve())
            for private_path in ("wiki/index.md", "raw/secret.txt", ".git/config"):
                private_url = instance.url.replace("index.html", private_path)
                try:
                    urlopen(private_url, timeout=5)
                except HTTPError as error:
                    self.assertEqual(error.code, 404)
                    error.close()
                else:
                    self.fail(f"Le chemin privé {private_path} a été exposé")
            malicious = Request(instance.url, headers={"Host": "evil.example"})
            try:
                urlopen(malicious, timeout=5)
            except HTTPError as error:
                self.assertEqual(error.code, 403)
                error.close()
            else:
                self.fail("Un Host étranger a été accepté")


if __name__ == "__main__":
    unittest.main()
