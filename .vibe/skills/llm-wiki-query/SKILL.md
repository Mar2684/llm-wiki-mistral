---
name: llm-wiki-query
description: Lookup une information dans le wiki et répond avec citations. Trigger sur "quoi", "comment", "pourquoi", "explique", "différence entre", ou toute question sur un sujet couvert par le wiki.
---

# Lookup — Wiki → réponse sourcée

Lookup une information dans le wiki structuré et répond avec citations.

## Steps

1. **Locate** les pages pertinentes via `llm-wiki/wiki/index.md`
2. **Read** les pages clés en suivant les wikilinks
3. **Synthesize** une réponse avec citations `[[page]]`
4. **Suggest** 1-2 pages connexes à explorer

## Done when

- [ ] La question est identifiée et comprise
- [ ] Toutes les pages pertinentes ont été lues
- [ ] La réponse cite les sources avec wikilinks resolvables
- [ ] Au moins une page connexe est suggérée
