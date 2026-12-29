#!/usr/bin/env python3
"""Compile puis sert uniquement app/ sur une interface loopback."""

from __future__ import annotations

import argparse
import os
import sys
import threading
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import build

APP_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = APP_DIR.parent
RUNTIME_PATH = APP_DIR / "data" / "server.ini"
LOG_PATH = APP_DIR / "data" / "server.log"


def configure_output() -> None:
    """Conserve les messages dans un journal lorsque Python n’a pas de console."""
    if sys.stdout is None:
        LOG_PATH.parent.mkdir(parents=True, exist_ok=True)
        stream = LOG_PATH.open("a", encoding="utf-8")
        sys.stdout = stream
        sys.stderr = stream
        return
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(line_buffering=True)
    if sys.stderr is None:
        sys.stderr = sys.stdout


def read_runtime(path: Path | None = None) -> dict[str, str]:
    path = path or RUNTIME_PATH
    values: dict[str, str] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        key, separator, value = line.partition("=")
        if separator:
            values[key] = value
    return values


def write_runtime(port: int, url: str) -> None:
    RUNTIME_PATH.parent.mkdir(parents=True, exist_ok=True)
    content = (
        f"pid={os.getpid()}\n"
        f"port={port}\n"
        f"url={url}\n"
        f"root={PROJECT_ROOT}\n"
    )
    temporary = RUNTIME_PATH.with_name(RUNTIME_PATH.name + ".tmp")
    try:
        temporary.write_text(content, encoding="utf-8", newline="\n")
        temporary.replace(RUNTIME_PATH)
    finally:
        if temporary.exists():
            temporary.unlink()


def remove_runtime() -> None:
    """Supprime uniquement le fichier appartenant au processus qui s’arrête."""
    try:
        if int(read_runtime().get("pid", "0")) == os.getpid():
            RUNTIME_PATH.unlink(missing_ok=True)
    except (OSError, TypeError, ValueError):
        pass


class AppRequestHandler(SimpleHTTPRequestHandler):
    """Fichiers statiques de l’instance, sans exposition de raw/, wiki/ ou .git/."""

    def send_head(self):
        host = self.headers.get("Host", "")
        hostname = host.rsplit(":", 1)[0].lower() if host.count(":") == 1 else host.lower()
        if hostname not in {"127.0.0.1", "localhost"}:
            self.send_error(403, "Host non autorisé")
            return None
        return super().send_head()

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; "
            "base-uri 'none'; form-action 'self'; frame-src 'self'; frame-ancestors 'self'",
        )
        super().end_headers()


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Lance l’application de ce Second Brain.")
    parser.add_argument("--port", type=int, default=0, help="Port local ; 0 choisit un port libre (défaut).")
    parser.add_argument("--no-browser", action="store_true", help="Ne pas ouvrir le navigateur automatiquement.")
    parser.add_argument("--no-build", action="store_true", help="Utiliser le snapshot existant sans le régénérer.")
    parser.add_argument("--commits", type=int, default=30, help="Nombre maximal de commits à compiler.")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    configure_output()
    args = parse_args(argv)
    if not 0 <= args.port <= 65535:
        print("Erreur : le port doit être compris entre 0 et 65535.", file=sys.stderr)
        return 2
    if args.no_build:
        if not build.SNAPSHOT_PATH.is_file():
            print("Erreur : app/data/snapshot.js est absent. Lancez python app/build.py.", file=sys.stderr)
            return 1
    else:
        snapshot = build.build_snapshot(PROJECT_ROOT, max(1, args.commits))
        build.write_snapshot(snapshot)
        stats = snapshot["wiki"]["stats"]
        print(f"Snapshot compilé : {stats['pages']} pages, {stats['issues']} alertes, {len(snapshot['git']['commits'])} commits.")

    handler = partial(AppRequestHandler, directory=str(APP_DIR))
    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), handler)
    except OSError as error:
        print(f"Erreur : impossible d’écouter sur le port {args.port} : {error}", file=sys.stderr)
        return 1

    host, port = server.server_address[:2]
    url = f"http://{host}:{port}/index.html"
    print(f"Second Brain : {PROJECT_ROOT.name}")
    print(f"Instance isolée : {PROJECT_ROOT}")
    print(f"Application : {url}")
    print("Serveur limité à app/ sur 127.0.0.1 — Ctrl+C pour arrêter.")
    try:
        write_runtime(port, url)
    except OSError as error:
        server.server_close()
        print(f"Erreur : impossible d’écrire le fichier d’état : {error}", file=sys.stderr)
        return 1
    if not args.no_browser:
        timer = threading.Timer(0.4, lambda: webbrowser.open(url))
        timer.daemon = True
        timer.start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nArrêt de l’instance.")
    finally:
        server.server_close()
        remove_runtime()
    return 0


if __name__ == "__main__":
    sys.exit(main())
