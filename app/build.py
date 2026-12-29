#!/usr/bin/env python3
"""Compile le Second Brain voisin de ce dossier app/ en un snapshot statique.

Lecture seule pour raw/, wiki/ et .git/. Seul app/data/snapshot.js est écrit.
Aucune dépendance tierce n'est requise.
"""

from __future__ import annotations

import argparse
import json
import os
import posixpath
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable
from urllib.parse import unquote

APP_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = APP_DIR.parent
SNAPSHOT_PATH = APP_DIR / "data" / "snapshot.js"
SCHEMA_VERSION = 1
GIT_PATHSPEC = [".", ":(exclude)raw/**", ":(exclude)raw"]
TYPE_BY_FOLDER = {
    "concepts": "concept",
    "entities": "entity",
    "sources": "source",
    "synthesis": "synthesis",
}
TYPE_ALIASES = {
    "concept": "concept",
    "concepts": "concept",
    "entity": "entity",
    "entities": "entity",
    "entité": "entity",
    "entités": "entity",
    "source": "source",
    "sources": "source",
    "synthesis": "synthesis",
    "syntheses": "synthesis",
    "synthèse": "synthesis",
    "synthèses": "synthesis",
}
EDGE_PRIORITY = {"relation": 1, "synthesis": 2, "citation": 3, "contradiction": 4}
WIKILINK_RE = re.compile(r"!?\[\[([^\]]+)\]\]")
DATE_HEADING_RE = re.compile(
    r"^##\s+(?:\[(\d{4}-\d{2}-\d{2})\]|(\d{4}-\d{2}-\d{2}))\s*(.*)$"
)
CONTRADICTION_RE = re.compile(r"contradiction|contredit|conflit", re.IGNORECASE)
CONVENTIONAL_COMMIT_RE = re.compile(
    r"^(feat|fix|docs|chore|refactor|test|ci|build|style|perf)(?:\([^)]+\))?!?:\s*",
    re.IGNORECASE,
)


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def read_text(path: Path) -> str:
    with path.open("r", encoding="utf-8-sig", errors="replace", newline=None) as handle:
        return handle.read()


def parse_scalar(value: str) -> Any:
    value = value.strip()
    if not value:
        return ""
    if value.startswith("[["):
        return value
    if value.startswith("[") and value.endswith("]"):
        inner = value[1:-1].strip()
        return [parse_scalar(item) for item in inner.split(",")] if inner else []
    if len(value) >= 2 and value[0] == value[-1] and value[0] in {'"', "'"}:
        return value[1:-1]
    lowered = value.casefold()
    if lowered in {"null", "~"}:
        return None
    if lowered == "true":
        return True
    if lowered == "false":
        return False
    return value


def parse_frontmatter(text: str) -> tuple[dict[str, Any], str]:
    """Parse le sous-ensemble YAML utilisé par les templates du wiki."""
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        return {}, text
    end = next((index for index, line in enumerate(lines[1:], 1) if line.strip() == "---"), None)
    if end is None:
        return {}, text

    data: dict[str, Any] = {}
    current_key: str | None = None
    for line in lines[1:end]:
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        indented = line[:1].isspace()
        stripped = line.strip()
        if stripped.startswith("-") and current_key:
            item = stripped[1:].strip()
            if not isinstance(data.get(current_key), list):
                data[current_key] = []
            data[current_key].append(parse_scalar(item))
            continue
        if not indented and ":" in line:
            key, value = line.split(":", 1)
            key = key.strip()
            if not key:
                continue
            if value.strip():
                data[key] = parse_scalar(value)
                current_key = None
            else:
                data[key] = []
                current_key = key
    return data, "\n".join(lines[end + 1 :]).lstrip("\r\n")


def as_list(value: Any) -> list[Any]:
    if value is None:
        return []
    return value if isinstance(value, list) else [value]


def scalar_text(value: Any) -> str:
    if value is None or isinstance(value, (list, dict)):
        return ""
    if isinstance(value, bool):
        return "true" if value else "false"
    return str(value).strip()


def normalize_type(value: Any, folder: str) -> str:
    raw = scalar_text(value).casefold()
    if raw:
        return TYPE_ALIASES.get(raw, "unknown")
    return TYPE_BY_FOLDER.get(folder, "unknown")


def clean_markdown(text: str) -> str:
    def replace_wikilink(match: re.Match[str]) -> str:
        raw = match.group(1)
        target, *alias = raw.split("|", 1)
        return (alias[0] if alias else target.split("#", 1)[0]).strip()

    text = WIKILINK_RE.sub(replace_wikilink, text)
    text = re.sub(r"!\[([^\]]*)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"[`*_~#>]", "", text)
    return re.sub(r"\s+", " ", text).strip()


def truncate(text: str, limit: int = 280) -> str:
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


def extract_summary(body: str) -> str:
    lines = body.splitlines()
    preferred = {"summary", "résumé", "resume", "overview", "definition", "définition"}
    current_heading = ""
    fallback = ""
    index = 0
    while index < len(lines):
        line = lines[index].strip()
        heading = re.match(r"^#{1,6}\s+(.+)$", line)
        if heading:
            current_heading = clean_markdown(heading.group(1)).casefold()
            index += 1
            continue
        if not line or line.startswith(("-", "*", "+", ">", "|", "<!--")):
            index += 1
            continue
        paragraph = [line]
        index += 1
        while index < len(lines) and lines[index].strip() and not lines[index].lstrip().startswith("#"):
            paragraph.append(lines[index].strip())
            index += 1
        candidate = truncate(clean_markdown(" ".join(paragraph)))
        if candidate and not fallback and not re.match(r"^#{1,6}", line):
            fallback = candidate
        if candidate and current_heading in preferred:
            return candidate
    if fallback:
        return fallback
    title = next((clean_markdown(line) for line in lines if line.startswith("# ")), "")
    return title


def first_title(body: str, stem: str, frontmatter: dict[str, Any]) -> str:
    explicit = scalar_text(frontmatter.get("title"))
    if explicit:
        return explicit
    for line in body.splitlines():
        match = re.match(r"^#\s+(.+?)\s*#*\s*$", line)
        if match:
            return clean_markdown(match.group(1))
    return stem.replace("-", " ").replace("_", " ")


def iter_wikilinks(text: str) -> Iterable[tuple[str, str]]:
    for match in WIKILINK_RE.finditer(text):
        raw = match.group(1).strip()
        target = raw.split("|", 1)[0].split("#", 1)[0].strip()
        if target:
            yield raw, target


def normalize_link_target(target: str) -> str:
    target = unquote(target.strip().replace("\\", "/"))
    target = re.sub(r"\.md$", "", target, flags=re.IGNORECASE)
    target = target.lstrip("/")
    normalized = posixpath.normpath(target) if target else ""
    return "" if normalized == "." else normalized


class PageResolver:
    """Résout les chemins, noms de fichiers et titres sans arbitrage ambigu."""

    def __init__(self, pages: list[dict[str, Any]]) -> None:
        self.paths: dict[str, list[str]] = {}
        self.stems: dict[str, list[str]] = {}
        self.titles: dict[str, list[str]] = {}
        for page in pages:
            page_id = page["id"]
            self._add(self.paths, page_id.casefold(), page_id)
            self._add(self.paths, page["relativePath"].casefold(), page_id)
            self._add(self.stems, page_id.rsplit("/", 1)[-1].casefold(), page_id)
            self._add(self.titles, page["title"].casefold(), page_id)

    @staticmethod
    def _add(mapping: dict[str, list[str]], key: str, page_id: str) -> None:
        mapping.setdefault(key, [])
        if page_id not in mapping[key]:
            mapping[key].append(page_id)

    @staticmethod
    def _unique(candidates: list[str]) -> tuple[str | None, str | None]:
        candidates = list(dict.fromkeys(candidates))
        if len(candidates) == 1:
            return candidates[0], None
        if len(candidates) > 1:
            return None, "ambiguous"
        return None, "missing"

    def resolve(self, target: str, from_id: str | None = None) -> tuple[str | None, str | None]:
        normalized = normalize_link_target(target)
        if not normalized:
            return None, "missing"
        raw_target = target.strip().replace("\\", "/")
        if from_id and raw_target.startswith("."):
            relative = posixpath.normpath(posixpath.join(posixpath.dirname(from_id), normalized))
            candidates = self.paths.get(relative.casefold(), [])
            if candidates:
                return self._unique(candidates)
        candidates = self.paths.get(normalized.casefold(), [])
        if candidates:
            return self._unique(candidates)
        if from_id and "/" in normalized and not raw_target.startswith("/"):
            relative = posixpath.normpath(posixpath.join(posixpath.dirname(from_id), normalized))
            candidates = self.paths.get(relative.casefold(), [])
            if candidates:
                return self._unique(candidates)
        if "/" not in normalized:
            stem_candidates = self.stems.get(normalized.rsplit("/", 1)[-1].casefold(), [])
            if stem_candidates:
                return self._unique(stem_candidates)
            return self._unique(self.titles.get(normalized.casefold(), []))
        return None, "missing"


def load_pages(root: Path) -> list[dict[str, Any]]:
    wiki = root / "wiki"
    if not wiki.is_dir():
        return []
    pages: list[dict[str, Any]] = []
    for path in sorted(wiki.rglob("*.md"), key=lambda item: item.as_posix().casefold()):
        relative = path.relative_to(wiki)
        if relative.as_posix() in {"index.md", "log.md"} or any(
            part.startswith(".") for part in relative.parts
        ):
            continue
        text = read_text(path)
        frontmatter, body = parse_frontmatter(text)
        folder = relative.parts[0] if len(relative.parts) > 1 else ""
        page_id = relative.with_suffix("").as_posix()
        page: dict[str, Any] = {
            "id": page_id,
            "title": first_title(body, path.stem, frontmatter),
            "type": normalize_type(frontmatter.get("type"), folder),
            "created": scalar_text(frontmatter.get("created")),
            "path": path.relative_to(root).as_posix(),
            "relativePath": relative.as_posix(),
            "folder": folder,
            "frontmatter": frontmatter,
            "summary": extract_summary(body),
            "content": body,
            "_body": body,
            "_links": [],
        }
        for line_number, line in enumerate(body.splitlines(), 1):
            for raw, target in iter_wikilinks(line):
                page["_links"].append(
                    {"raw": raw, "target": target, "line": line_number, "text": line.strip(), "field": "body"}
                )
        for field in ("sources", "related"):
            for value in as_list(frontmatter.get(field)):
                for raw, target in iter_wikilinks(scalar_text(value)):
                    page["_links"].append(
                        {"raw": raw, "target": target, "line": 0, "text": field, "field": field}
                    )
        pages.append(page)
    return pages


def build_wiki(root: Path) -> dict[str, Any]:
    pages = load_pages(root)
    by_id = {page["id"]: page for page in pages}
    resolver = PageResolver(pages)
    edges: dict[tuple[str, str], dict[str, str]] = {}
    issues: list[dict[str, Any]] = []
    issue_keys: set[tuple[str, ...]] = set()

    def add_issue(kind: str, severity: str, title: str, description: str, page_id: str | None, target: str = "") -> None:
        key = (kind, page_id or "", target)
        if key in issue_keys:
            return
        issue_keys.add(key)
        issues.append(
            {
                "id": ":".join(key),
                "kind": kind,
                "severity": severity,
                "title": title,
                "description": description,
                "pageId": page_id,
                "target": target,
            }
        )

    def add_edge(from_id: str, to_id: str, kind: str) -> None:
        if from_id == to_id or from_id not in by_id or to_id not in by_id:
            return
        key = (from_id, to_id)
        previous = edges.get(key)
        if previous and EDGE_PRIORITY[previous["kind"]] >= EDGE_PRIORITY[kind]:
            return
        edges[key] = {"from": from_id, "to": to_id, "kind": kind}

    def add_resolved_edge(from_id: str, to_id: str, hint: str | None = None, contradiction: bool = False) -> None:
        if contradiction:
            add_edge(from_id, to_id, "contradiction")
            return
        from_type = by_id[from_id]["type"]
        to_type = by_id[to_id]["type"]
        if hint == "citation" or (from_type == "source") != (to_type == "source"):
            if from_type == "source" and to_type != "source":
                add_edge(from_id, to_id, "citation")
            elif to_type == "source" and from_type != "source":
                add_edge(to_id, from_id, "citation")
            else:
                add_edge(from_id, to_id, "relation")
            return
        if from_type == "synthesis" or to_type == "synthesis":
            if from_type == "synthesis" and to_type != "synthesis":
                add_edge(to_id, from_id, "synthesis")
            else:
                add_edge(from_id, to_id, "synthesis")
            return
        add_edge(from_id, to_id, "relation")

    for page in pages:
        page_id = page["id"]
        for link in page["_links"]:
            target_id, error = resolver.resolve(link["target"], page_id)
            if error:
                title = "Lien ambigu" if error == "ambiguous" else "Lien cassé"
                add_issue(
                    "ambiguous-link" if error == "ambiguous" else "broken-link",
                    "danger" if error == "ambiguous" else "warning",
                    title,
                    f"« {link['target']} » ne correspond à aucune page unique.",
                    page_id,
                    link["target"],
                )
                continue
            assert target_id is not None
            contradiction = bool(CONTRADICTION_RE.search(link["text"]))
            hint = "citation" if link["field"] == "sources" else None
            add_resolved_edge(page_id, target_id, hint, contradiction)
            if contradiction:
                add_issue(
                    "contradiction",
                    "danger",
                    "Contradiction explicite",
                    truncate(clean_markdown(link["text"]), 220),
                    page_id,
                    target_id,
                )

    edge_list = sorted(edges.values(), key=lambda edge: (edge["from"], edge["to"], edge["kind"]))
    neighbors: dict[str, set[str]] = {page["id"]: set() for page in pages}
    for edge in edge_list:
        neighbors[edge["from"]].add(edge["to"])
        neighbors[edge["to"]].add(edge["from"])

    index_path = root / "wiki" / "index.md"
    indexed: set[str] = set()
    if index_path.is_file():
        for _raw, target in iter_wikilinks(read_text(index_path)):
            target_id, error = resolver.resolve(target, "index")
            if target_id and not error:
                indexed.add(target_id)
    else:
        add_issue("missing-index", "warning", "Index absent", "wiki/index.md est introuvable.", None)

    for page in pages:
        page_id = page["id"]
        connected = sorted(neighbors[page_id])
        source_ids = sorted(
            {
                (edge["to"] if edge["from"] == page_id else edge["from"])
                for edge in edge_list
                if edge["kind"] == "citation"
                and page_id in {edge["from"], edge["to"]}
                and by_id[edge["to"] if edge["from"] == page_id else edge["from"]]["type"] == "source"
            }
        )
        page["links"] = connected
        page["sources"] = source_ids
        page["related"] = [item for item in connected if item not in source_ids]
        page["incoming"] = sorted(edge["from"] for edge in edge_list if edge["to"] == page_id)
        page["outgoing"] = sorted(edge["to"] for edge in edge_list if edge["from"] == page_id)
        page["orphan"] = not connected
        page["indexed"] = page_id in indexed

        if page["orphan"]:
            add_issue("orphan", "warning", "Page orpheline", "Aucun lien résolu ne relie cette page.", page_id)
        if page["type"] in {"concept", "entity", "synthesis"} and not source_ids:
            add_issue("missing-source", "warning", "Source manquante", "Aucune source résolue n’est citée.", page_id)
        if index_path.is_file() and page_id not in indexed:
            add_issue("not-indexed", "info", "Absente de l’index", "La page n’est pas liée depuis wiki/index.md.", page_id)
        if page["type"] == "unknown" or not page["created"] or "YYYY" in page["created"].upper():
            add_issue(
                "missing-metadata",
                "info",
                "Métadonnées à compléter",
                "Vérifiez le type et la date created dans le frontmatter.",
                page_id,
            )

    log_path = root / "wiki" / "log.md"
    operations = parse_operations(read_text(log_path), resolver) if log_path.is_file() else []
    severity_rank = {"danger": 0, "warning": 1, "info": 2}
    issues.sort(key=lambda issue: (severity_rank.get(issue["severity"], 3), issue["kind"], issue["pageId"] or ""))
    weights = {
        "broken-link": 6,
        "ambiguous-link": 8,
        "orphan": 5,
        "missing-source": 4,
        "not-indexed": 2,
        "missing-metadata": 2,
        "contradiction": 10,
        "missing-index": 5,
    }
    health_score = None
    if pages:
        health_score = max(0, 100 - sum(weights.get(issue["kind"], 1) for issue in issues))

    public_pages = []
    for page in pages:
        public_pages.append({key: value for key, value in page.items() if not key.startswith("_")})
    stats = {
        "pages": len(pages),
        "links": len(edge_list),
        "concepts": sum(page["type"] == "concept" for page in pages),
        "entities": sum(page["type"] == "entity" for page in pages),
        "sources": sum(page["type"] == "source" for page in pages),
        "syntheses": sum(page["type"] == "synthesis" for page in pages),
        "operations": len(operations),
        "issues": len(issues),
        "orphans": sum(issue["kind"] == "orphan" for issue in issues),
        "brokenLinks": sum(issue["kind"] in {"broken-link", "ambiguous-link"} for issue in issues),
        "missingSources": sum(issue["kind"] == "missing-source" for issue in issues),
        "contradictions": sum(issue["kind"] == "contradiction" for issue in issues),
        "healthScore": health_score,
    }
    return {
        "rootExists": (root / "wiki").is_dir(),
        "pages": public_pages,
        "edges": edge_list,
        "issues": issues,
        "operations": operations,
        "stats": stats,
    }


def parse_operations(text: str, resolver: PageResolver) -> list[dict[str, Any]]:
    entries: list[dict[str, Any]] = []
    current: dict[str, Any] | None = None

    def flush() -> None:
        if current is not None:
            entries.append(current)

    for line in text.splitlines():
        match = DATE_HEADING_RE.match(line)
        if match:
            flush()
            current = {
                "date": match.group(1) or match.group(2),
                "heading": match.group(3).strip(),
                "lines": [],
                "order": len(entries),
            }
        elif line.startswith("## "):
            flush()
            current = None
        elif current is not None:
            current["lines"].append(line)
    flush()

    operations: list[dict[str, Any]] = []
    for entry in entries:
        heading_parts = [part.strip() for part in entry["heading"].split("|") if part.strip()]
        title = heading_parts[-1] if heading_parts else f"Opération du {entry['date']}"
        operation_type = heading_parts[0].upper() if len(heading_parts) > 1 else "OPERATION"
        details: list[str] = []
        page_names: list[str] = []
        for line in entry["lines"]:
            field = re.match(r"^\s*-\s+\*\*([^*]+)\*\*:\s*(.*)$", line)
            if not field:
                continue
            name = field.group(1).strip().casefold()
            value = field.group(2).strip()
            if name == "type":
                operation_type = value.split("|", 1)[0].strip().upper() or operation_type
            elif name in {"details", "détails", "detail", "description"}:
                details.append(value)
            elif name in {"pages affected", "pages affectées", "pages"}:
                linked = [target for _raw, target in iter_wikilinks(value)]
                page_names.extend(linked or [part.strip() for part in re.split(r"[,;]", value) if part.strip()])
        page_ids: list[str] = []
        page_titles: list[str] = []
        for name in page_names:
            page_id, error = resolver.resolve(name, "log")
            if page_id and not error:
                if page_id not in page_ids:
                    page_ids.append(page_id)
            elif name not in page_titles:
                page_titles.append(clean_markdown(name))
        operations.append(
            {
                "id": f"operation-{entry['order'] + 1:04d}",
                "date": entry["date"],
                "title": clean_markdown(title) or f"Opération du {entry['date']}",
                "type": operation_type,
                "details": clean_markdown(" ".join(details)),
                "pages": page_ids,
                "pageTitles": page_titles,
            }
        )
    operations.sort(key=lambda operation: (operation["date"], operation["id"]), reverse=True)
    return operations


def empty_git(repository: str, reason: str) -> dict[str, Any]:
    return {
        "available": False,
        "reason": reason,
        "repository": repository,
        "branch": "—",
        "status": "unavailable",
        "statusLabel": "INDISPONIBLE",
        "latest": "—",
        "ahead": None,
        "behind": None,
        "upstream": None,
        "remote": None,
        "scope": "Fichiers et diffs hors raw/ ; fusion comparée au premier parent.",
        "changed": 0,
        "changes": [],
        "commits": [],
    }


class GitReadError(RuntimeError):
    """Erreur de lecture Git à convertir en état indisponible non bloquant."""


def run_git(root: Path, args: list[str], timeout: int = 15) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["git", "-C", str(root), *args],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=timeout,
        check=False,
    )


def parse_status(text: str) -> list[dict[str, str]]:
    fields = text.split("\0")
    changes: list[dict[str, str]] = []
    index = 0
    while index < len(fields):
        entry = fields[index]
        index += 1
        if not entry:
            continue
        if len(entry) < 4:
            continue
        code = entry[:2]
        path = entry[3:]
        change = {"status": code, "path": path, "oldPath": ""}
        if "R" in code or "C" in code:
            if index < len(fields):
                change["oldPath"] = fields[index]
                index += 1
        changes.append(change)
    return changes


def commit_type(message: str) -> str:
    match = CONVENTIONAL_COMMIT_RE.match(message)
    return match.group(1).lower() if match else "other"


def commit_files(root: Path, commit_hash: str) -> tuple[list[dict[str, Any]], int, int]:
    lineage = run_git(root, ["rev-list", "--parents", "-n", "1", commit_hash])
    if lineage.returncode != 0:
        raise GitReadError(lineage.stderr.strip() or f"Impossible de lire les parents de {commit_hash}.")
    parents = lineage.stdout.split()
    if not parents:
        raise GitReadError(f"Lignée absente pour {commit_hash}.")
    if len(parents) == 1:
        options = ["diff-tree", "--root", "--no-commit-id", "-r", "-M"]
        targets = [commit_hash]
    else:
        options = ["diff-tree", "--no-commit-id", "-r", "-M"]
        targets = [parents[1], commit_hash]
    names = run_git(root, [*options, "--name-status", *targets, "--", *GIT_PATHSPEC])
    numbers = run_git(root, [*options, "--numstat", *targets, "--", *GIT_PATHSPEC])
    if names.returncode != 0:
        raise GitReadError(names.stderr.strip() or f"Impossible de lire les fichiers de {commit_hash}.")
    if numbers.returncode != 0:
        raise GitReadError(numbers.stderr.strip() or f"Impossible de lire le diff de {commit_hash}.")
    files: list[dict[str, Any]] = []
    for line in names.stdout.splitlines():
        if not line.strip():
            continue
        parts = line.split("\t")
        code = parts[0]
        if code.startswith(("R", "C")) and len(parts) >= 3:
            files.append({"status": code[0], "oldPath": parts[1], "path": parts[2], "additions": 0, "deletions": 0})
        elif len(parts) >= 2:
            files.append({"status": code[0], "oldPath": "", "path": parts[-1], "additions": 0, "deletions": 0})
    numeric_lines = [line for line in numbers.stdout.splitlines() if line.strip()]
    for index, file in enumerate(files):
        if index >= len(numeric_lines):
            break
        parts = numeric_lines[index].split("\t", 2)
        if len(parts) < 2:
            continue
        file["additions"] = int(parts[0]) if parts[0].isdigit() else 0
        file["deletions"] = int(parts[1]) if parts[1].isdigit() else 0
    additions = sum(file["additions"] for file in files)
    deletions = sum(file["deletions"] for file in files)
    return files, additions, deletions


def _read_git(root: Path, commit_limit: int = 30) -> dict[str, Any]:
    repository = root.name
    inside = run_git(root, ["rev-parse", "--is-inside-work-tree"])
    if inside.returncode != 0 or inside.stdout.strip() != "true":
        return empty_git(repository, "Git n’est pas initialisé à la racine de ce Second Brain.")
    top = run_git(root, ["rev-parse", "--show-toplevel"])
    if top.returncode != 0:
        return empty_git(repository, "Impossible de localiser la racine du dépôt Git.")
    if os.path.normcase(str(Path(top.stdout.strip()).resolve())) != os.path.normcase(str(root.resolve())):
        return empty_git(repository, "Le Second Brain doit être la racine de son propre dépôt Git.")

    branch_result = run_git(root, ["branch", "--show-current"])
    if branch_result.returncode != 0:
        raise GitReadError(branch_result.stderr.strip() or "Impossible de lire la branche Git.")
    branch = branch_result.stdout.strip() or "DETACHED"
    status_result = run_git(
        root,
        ["status", "--porcelain=v1", "-z", "--untracked-files=all", "--", *GIT_PATHSPEC],
    )
    if status_result.returncode != 0:
        raise GitReadError(status_result.stderr.strip() or "Impossible de lire l’état Git.")
    changes = parse_status(status_result.stdout)

    log_format = "%H%x1f%h%x1f%an%x1f%aI%x1f%s%x1f%b%x1e"
    log = run_git(root, ["log", f"-n{max(1, commit_limit)}", f"--pretty=format:{log_format}"])
    commits: list[dict[str, Any]] = []
    if log.returncode != 0:
        head = run_git(root, ["rev-parse", "--verify", "HEAD"])
        if head.returncode == 0:
            raise GitReadError(log.stderr.strip() or "Impossible de lire l’historique Git.")
    if log.returncode == 0:
        for record in log.stdout.split("\x1e"):
            record = record.strip("\r\n")
            if not record.strip():
                continue
            parts = record.split("\x1f", 5)
            if len(parts) != 6:
                continue
            full_hash, short_hash, author, date, subject, body = parts
            files, additions, deletions = commit_files(root, full_hash)
            commits.append(
                {
                    "hash": short_hash,
                    "fullHash": full_hash,
                    "message": subject.strip(),
                    "body": body.strip(),
                    "author": author.strip(),
                    "date": date.strip(),
                    "type": commit_type(subject.strip()),
                    "additions": additions,
                    "deletions": deletions,
                    "files": files,
                }
            )

    upstream_result = run_git(root, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{upstream}"])
    upstream = upstream_result.stdout.strip() if upstream_result.returncode == 0 else None
    ahead: int | None = None
    behind: int | None = None
    if upstream:
        counts = run_git(root, ["rev-list", "--left-right", "--count", "HEAD...@{upstream}"])
        if counts.returncode != 0:
            raise GitReadError(counts.stderr.strip() or "Impossible de comparer la branche à son upstream.")
        values = counts.stdout.split()
        if len(values) == 2:
            ahead, behind = int(values[0]), int(values[1])
    remote_names = run_git(root, ["remote"])
    if remote_names.returncode != 0:
        raise GitReadError(remote_names.stderr.strip() or "Impossible de lire les remotes Git.")
    remote = None
    if remote_names.stdout.strip():
        first_remote = remote_names.stdout.splitlines()[0].strip()
        remote_result = run_git(root, ["remote", "get-url", first_remote])
        remote = remote_result.stdout.strip() if remote_result.returncode == 0 else first_remote

    changed = len(changes)
    return {
        "available": True,
        "reason": None,
        "repository": repository,
        "branch": branch,
        "status": "modified" if changed else "clean",
        "statusLabel": f"{changed:02d} MODIFICATION{'S' if changed > 1 else ''}" if changed else "PROPRE HORS RAW/",
        "scope": "Fichiers et diffs hors raw/ ; fusion comparée au premier parent.",
        "latest": commits[0]["hash"] if commits else "—",
        "ahead": ahead,
        "behind": behind,
        "upstream": upstream,
        "remote": remote,
        "changed": changed,
        "changes": changes,
        "commits": commits,
    }


def build_git(root: Path, commit_limit: int = 30) -> dict[str, Any]:
    """Convertit toute erreur Git en état explicite sans bloquer le wiki."""
    try:
        return _read_git(root, commit_limit)
    except (OSError, subprocess.TimeoutExpired, GitReadError) as error:
        return empty_git(root.name, f"Lecture Git impossible : {error}")


def build_snapshot(root: Path, commit_limit: int = 30) -> dict[str, Any]:
    root = root.resolve()
    wiki = build_wiki(root)
    git = build_git(root, commit_limit)
    warnings = []
    if not wiki["rootExists"]:
        warnings.append("Le dossier wiki/ est absent : aucune page à afficher.")
    if not git["available"]:
        warnings.append(git["reason"])
    return {
        "schemaVersion": SCHEMA_VERSION,
        "generatedAt": utc_now(),
        "project": {"name": root.name, "root": ".", "app": "app"},
        "wiki": wiki,
        "git": git,
        "warnings": warnings,
    }


def serialize_snapshot(snapshot: dict[str, Any]) -> str:
    payload = json.dumps(snapshot, ensure_ascii=False, separators=(",", ":"))
    payload = payload.replace("</", "<\\/").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    return (
        "/* Généré par app/build.py — ne pas éditer. */\n"
        f"window.SECOND_BRAIN_SNAPSHOT = {payload};\n"
    )


def write_snapshot(snapshot: dict[str, Any], output: Path = SNAPSHOT_PATH) -> None:
    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = output.with_name(output.name + ".tmp")
    try:
        temporary.write_text(serialize_snapshot(snapshot), encoding="utf-8", newline="\n")
        temporary.replace(output)
    finally:
        if temporary.exists():
            temporary.unlink()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Compile le snapshot local du Second Brain.")
    parser.add_argument("--commits", type=int, default=30, help="Nombre maximal de commits Git (défaut : 30).")
    args = parser.parse_args(argv)
    snapshot = build_snapshot(PROJECT_ROOT, max(1, args.commits))
    write_snapshot(snapshot)
    stats = snapshot["wiki"]["stats"]
    print(f"Second Brain : {snapshot['project']['name']}")
    print(f"Wiki : {stats['pages']} pages, {stats['links']} liens, {stats['issues']} alertes")
    print(f"Chronologie : {stats['operations']} opérations")
    if snapshot["git"]["available"]:
        print(f"Git : {snapshot['git']['branch']}, {snapshot['git']['changed']} changement(s), {len(snapshot['git']['commits'])} commit(s)")
    else:
        print(f"Git : indisponible — {snapshot['git']['reason']}")
    print(f"Snapshot : {SNAPSHOT_PATH.relative_to(PROJECT_ROOT).as_posix()}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
