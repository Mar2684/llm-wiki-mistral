# LLM Wiki — Schema

You are the compiler. Raw sources are source code. The wiki is the executable.

## Skills

Load the relevant skill when the user's request matches its trigger:

| Skill | Leading word | Trigger |
|-------|-------------|---------|
| `llm-wiki-ingest` | **compile** | "compile", "ingère", "ajoute", dépôt dans `llm-wiki/raw/` |
| `llm-wiki-query` | **lookup** | "quoi", "comment", "pourquoi", "explique" |
| `llm-wiki-lint` | **audit** | "check", "lint", "audit", "cohérence" |
| `session-to-source` | **capture** | "capture cette session", "sauvegarde cette conversation", "exporte en source" |

## Architecture

```
secondBrain/
├── llm-wiki/         # Tout le LLM Wiki est contenu ici
│   ├── raw/          # Immutable sources (NEVER modify)
│   ├── wiki/         # LLM-owned knowledge base
│   │   ├── index.md      # Catalog (update on every ingest)
│   │   ├── log.md        # Append-only operation log
│   │   ├── concepts/     # Ideas, theories, frameworks
│   │   ├── entities/     # People, orgs, places
│   │   ├── sources/      # One summary per source
│   │   └── synthesis/    # Cross-cutting syntheses
│   └── templates/    # Page templates (reference)
├── .vibe/skills/     # Operation skills
└── AGENTS.md         # This schema
```

## Page Conventions

**Naming:**
- Sources: `YYYY-MM-DD-slug-title.md`
- Concepts: `concept-name.md` (lowercase, hyphens)
- Entities: `Firstname Lastname.md` or `Organization Name.md`

**Linking:** Obsidian wikilinks `[[page-name]]`. Always link related pages. Link back to sources for citations.

**Frontmatter:**
```yaml
---
type: concept | entity | source | synthesis
created: YYYY-MM-DD
sources: [[source-page]]
related: [[related-page]]
---
```

## Templates

Refer to `llm-wiki/templates/` for page structures:
- `concept.md` — ideas, theories, frameworks
- `entity.md` — people, organizations, places
- `source.md` — source summaries
- `synthesis.md` — high-level syntheses

## Rules

1. Never modify `llm-wiki/raw/`
2. Always update `llm-wiki/wiki/index.md` after page changes
3. Always append to `llm-wiki/wiki/log.md` after each operation
4. Always cite sources in responses
5. Maintain cross-references — link related pages
6. Flag contradictions — note when new info conflicts
7. Keep pages concise — summaries, not dumps

## Git

Version control this folder. Commit after each ingest. Enables rollback.

## Evolution

This schema co-evolves with your needs. Update it as you discover what works.
