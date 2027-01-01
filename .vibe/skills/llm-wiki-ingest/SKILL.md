---
name: llm-wiki-ingest
description: Compile une source brute (fichier dans llm-wiki/raw/ ou URL) en pages wiki interconnectées. Trigger sur "compile", "ingère", "ajoute au wiki", "traite ce fichier", ou tout dépôt de fichier dans llm-wiki/raw/.
---

# Ingest — Compile source → wiki

Compile une source brute en pages wiki structurées et interconnectées.

## Steps

1. **Read** la source intégralement (fichier llm-wiki/raw/ ou fetch URL)
2. **Extract** concepts, entities, relationships, key takeaways
3. **Compile** en pages wiki selon les templates de `llm-wiki/templates/`
4. **Link** avec wikilinks `[[page]]` vers pages existantes et nouvelles
5. **Index** dans `llm-wiki/wiki/index.md`
6. **Log** dans `llm-wiki/wiki/log.md`

## Done when

- [ ] 100% de la source lue, y compris annexes et références
- [ ] Chaque concept/entity significatif a sa page wiki
- [ ] Tous les wikilinks resolvent vers des pages existantes
- [ ] Les pages existantes liées ont été mises à jour avec backlinks
- [ ] `index.md` liste toutes les nouvelles pages
- [ ] `log.md` contient une entrée datée décrivant l'opération
