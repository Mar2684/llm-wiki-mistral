---
name: llm-wiki-context
description: Charge le contexte de travail depuis le wiki. Trigger sur "contexte", "charge le wiki", "boote". Sans sujet → index + synthèses. Avec sujet → parcours économe + synthèse.
---

# Context — Wiki → mémoire

Charge le contexte pertinent depuis le wiki en mémoire pour la conversation en cours.

## Steps

1. **Detect** la présence d'un sujet dans le prompt
   - Critère : un sujet identifiable est-il mentionné ?

2. **Branch** selon le résultat :
   - **Sans sujet** → lis `index.md` + toutes les pages de `synthesis/`
   - **Avec sujet** → suis au step 3

3. **Parcourt** le wiki de façon économe (si sujet) :
   - Lis `index.md` pour identifier les pages candidates
   - Suis les wikilinks pertinenment depuis les candidates
   - Critère : toutes les pages pertinentes au sujet sont identifiées

4. **Synthétise** en conservant l'information réellement utile au sujet
   - Critère : le contexte en mémoire ne contient que l'information pertinente

5. **Charge** le contexte synthétisé en mémoire pour la conversation
   - Critère : le contexte est disponible pour les prochains échanges

## Done when

- [ ] Le branching (sujet / pas de sujet) a été détecté et suivi
- [ ] Les pages nécessaires ont été lues
- [ ] Le contexte est synthétisé et chargé en mémoire
- [ ] Seule l'information pertinente (au sujet ou générale) est conservée
