---
name: session-to-source
description: Capture une session en source markdown dans raw/. Trigger sur "capture", "exporte en source", "sauvegarde conversation".
---

# Capture — Session → source

Capture la conversation courante en source markdown dans `raw/`.

## Steps

1. **Structure** la conversation en markdown (titre, date, messages user/assistant ordonnés)
2. **Write** dans `raw/YYYY-MM-DD-slug.md`

## Done when

- [ ] Tous les messages de la session sont inclus (user + assistant)
- [ ] Le fichier existe dans `raw/` avec le format `YYYY-MM-DD-slug.md`
- [ ] Le contenu est structuré en markdown lisible
