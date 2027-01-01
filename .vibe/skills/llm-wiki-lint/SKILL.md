---
name: llm-wiki-lint
description: Audit la santé du wiki pour contradictions, orphelins, liens cassés, et gaps. Trigger sur "check", "lint", "audit", "vérifie la cohérence", "nettoie le wiki".
---

# Audit — Wiki health check

Audit la santé et la cohérence du wiki.

## Steps

1. **Scan** toutes les pages pour contradictions entre affirmations
2. **Detect** pages orphelines (zéro lien entrant ou sortant)
3. **Verify** que tous les wikilinks `[[page]]` resolvent
4. **Flag** claims potentiellement obsolètes
5. **Identify** gaps (concepts mentioned mais non documentés)
6. **Report** dans `llm-wiki/wiki/lint-report.md`

## Done when

- [ ] 100% des pages wiki scannées
- [ ] Contradictions listées avec pages concernées
- [ ] Pages orphelines identificiées
- [ ] Liens cassés listés
- [ ] Claims obsolètes signalés
- [ ] Gaps identifiés avec suggestions de sources
- [ ] `lint-report.md` créé ou mis à jour avec tous les findings
