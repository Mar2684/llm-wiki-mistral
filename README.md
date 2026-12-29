# LLM Wiki — Mistral

Une base de connaissances personnelle alimentée par LLM, basée sur le pattern [LLM Wiki d'Andrej Karpathy](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f).

## Qu'est-ce que c'est ?

Un système où :
- **raw/** contient vos sources brutes (PDF, articles, notes) — immuables
- **wiki/** contient la base de connaissances générée par LLM — pages interconnectées
- **app/** est une interface graphique locale pour visualiser le wiki
- L'LLM compile vos sources en pages wiki structurées et répond à vos questions avec citations

## Démarrage rapide

### 1. Cloner le dépôt
```bash
git clone https://github.com/Mar2684/llm-wiki-mistral.git
cd llm-wiki-mistral
```

### 2. Ajouter vos sources
Déposez vos fichiers (PDF, Markdown, texte) dans le dossier `raw/`.

### 3. Ouvrir avec Vibe
Ouvrez une session Vibe dans ce dossier et dites à l'LLM :
> « Ingère les sources dans raw/ et construis le wiki »

### 4. Poser des questions
> « Qu'est-ce que X ? »
> « Explique la différence entre A et B »

L'LLM cherche dans le wiki et répond avec des citations [[page]].

### 5. Visualiser le wiki (optionnel)

**Windows — sans terminal :** double-cliquez sur `Ouvrir Second Brain.vbs`

**Avec Python :** `python app/serve.py`

## Structure

```text
llm-wiki-mistral/
├── Ouvrir Second Brain.vbs  # Double-clic launcher (Windows)
├── Fermer Second Brain.vbs  # Double-clic shutdown (Windows)
├── LISEZ-MOI.txt            # Instructions Windows simples
├── raw/              # Vos sources brutes (immuables)
├── wiki/             # Base de connaissances générée par LLM
│   ├── index.md      # Catalogue de toutes les pages
│   ├── log.md        # Journal des opérations
│   ├── concepts/     # Idées, théories, frameworks
│   ├── entities/     # Personnes, organisations, lieux
│   ├── sources/      # Résumé de chaque source
│   └── synthesis/    # Synthèses cross-source
├── app/              # Interface graphique locale
│   ├── index.html    # Graphe global (page par défaut)
│   ├── provenance.html
│   ├── sante.html
│   ├── chronologie.html
│   ├── git.html
│   ├── build.py      # Compile wiki + Git → snapshot
│   ├── serve.py      # Serveur local
│   ├── assets/       # JS/CSS du frontend
│   ├── data/         # Fichiers générés (snapshot.js, logs)
│   └── tests/        # Tests Python et Node
├── templates/        # Templates de pages (référence)
├── .vibe/skills/     # Skills d'opération LLM
├── AGENTS.md         # Schéma pour l'LLM (lu au démarrage)
└── README.md         # Ce fichier
```

## Commandes pour l'LLM

Dites simplement en langage naturel :

| Vous dites | L'LLM fait |
|------------|------------|
| « Ingère les sources » | Lit raw/, crée les pages wiki |
| « Qu'est-ce que X ? » | Cherche dans le wiki, répond avec citations |
| « Ajoute ce fichier » | Ingère une nouvelle source, met à jour le wiki |
| « Fais un check » | Audite les contradictions, orphelins, gaps |
| « Capture cette session » | Sauvegarde la conversation en source |

## Application graphique

L'app offre :
- Un **graphe global** interactif des pages wiki
- La **provenance** des informations (sources → concepts → synthèses)
- Un contrôle de **santé** du wiki (liens cassés, orphelins)
- Une **chronologie** des opérations
- Une vue **Git** du dépôt local

Voir [app/README.md](app/README.md) pour les détails.

## Templates de pages

Les templates dans `templates/` définissent la structure :
- **concept.md** — idées, théories, frameworks
- **entity.md** — personnes, organisations, lieux
- **source.md** — résumés de sources
- **synthesis.md** — synthèses de haut niveau

## Rules

1. Ne jamais modifier `raw/` — les sources sont immuables
2. Toujours mettre à jour `index.md` après les changements
3. Toujours ajouter au `log.md` après chaque opération
4. Toujours citer les sources dans les réponses
5. Maintenir les références croisées — lier les pages liées
6. Signaler les contradictions
7. Garder les pages concises — résumés, pas des dumps

## Git

Versionnez ce dossier. Committez après chaque ingest. Cela permet le rollback.

## Pour aller plus loin

- Utilisez **Obsidian** comme alternative pour visualiser le graphe Markdown
- Éditez **AGENTS.md** pour adapter le schéma à vos besoins
- Les skills dans **.vibe/skills/** définissent les opérations disponibles
