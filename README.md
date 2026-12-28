# Second Brain — LLM Wiki

A personal knowledge base powered by LLM, based on [Andrej Karpathy's LLM Wiki pattern](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f).

## Quick Start

1. **Add sources** to `raw/` (PDFs, articles, notes, etc.)
2. **Open a Vibe session** in this folder
3. **Tell the LLM to ingest**: `"Ingère les sources dans raw/ et construis le wiki"`
4. **Ask questions** about your knowledge base
5. **Browse the wiki** with Obsidian or any Markdown editor

## Structure

```
secondBrain/
├── raw/              # Your immutable sources (you add files here)
├── wiki/             # LLM-generated knowledge base
│   ├── index.md      # Catalog of all pages
│   ├── log.md        # Operation log
│   ├── concepts/     # Ideas, theories, frameworks
│   ├── entities/     # People, organizations, places
│   ├── sources/      # Summary of each source
│   └── synthesis/    # High-level cross-source syntheses
├── templates/        # Page templates (reference)
├── AGENTS.md         # Schema for the LLM (read at session start)
└── README.md         # This file
```

## Commands for the LLM

Just tell the LLM in natural language:

| You say | LLM does |
|---------|----------|
| `"Ingère les sources"` | Reads raw/, creates wiki pages |
| `"Qu'est-ce que X ?"` | Searches wiki, answers with citations |
| `"Ajoute ce fichier"` | Ingests new source, updates wiki |
| `"Fais un check"` | Lints for contradictions, orphans, gaps |

## Tips

- **Use Obsidian** to browse the wiki with graph view and backlinks
- **Use Git** for version control (commit after each ingest)
- **Keep raw/ immutable** — never edit sources, let the LLM summarize in wiki/
- **The schema evolves** — edit AGENTS.md as you discover what works

## Reusing This Template

To create a new second brain for another project:
1. Copy this entire folder
2. Rename it
3. Start adding sources to `raw/`
4. Open a Vibe session and start ingesting
