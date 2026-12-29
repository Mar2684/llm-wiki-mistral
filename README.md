# Second Brain — LLM Wiki

Une base de connaissances personnelle alimentée par LLM, basée sur le pattern [LLM Wiki d'Andrej Karpathy](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f).

## Pour commencer (vous ne connaissez rien à cela ?)

1. **Déposez vos sources** dans le dossier `raw/` (PDF, articles, notes, etc.)
2. **Ouvrez une session Vibe** dans ce dossier
3. **Dites à l'LLM** : « Ingère les sources dans raw/ et construis le wiki »
4. **Posez des questions** : « Qu'est-ce que X ? », « Explique la différence entre A et B »
5. **Visualisez** : double-cliquez sur `Ouvrir Second Brain.vbs` (Windows) ou lancez `python app/serve.py`

C'est tout. L'LLM s'occupe du reste.

---

## Qu'est-ce que c'est ?

Un système où :
- **raw/** contient vos sources brutes — **immuables**, ne jamais les modifier
- **wiki/** contient la base de connaissances générée par LLM — pages interconnectées avec des wikilinks `[[page]]`
- **app/** est une interface graphique locale pour visualiser le wiki
- L'LLM compile vos sources en pages wiki structurées et répond à vos questions **avec citations**

## Commandes pour l'LLM

Dites simplement en langage naturel :

| Vous dites | L'LLM fait |
|------------|------------|
| « Ingère les sources » | Lit raw/, crée les pages wiki |
| « Qu'est-ce que X ? » | Cherche dans le wiki, répond avec citations |
| « Ajoute ce fichier » | Ingère une nouvelle source, met à jour le wiki |
| « Fais un check » | Audite les contradictions, orphelins, gaps |
| « Capture cette session » | Sauvegarde la conversation en source |

## Structure

```text
secondBrain/
├── Ouvrir Second Brain.vbs  # Double-clic launcher (Windows)
├── Fermer Second Brain.vbs  # Double-clic shutdown (Windows)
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

## Application graphique

L'application offre :
- Un **graphe global** interactif des pages wiki
- La **provenance** des informations (sources → concepts → synthèses)
- Un contrôle de **santé** du wiki (liens cassés, orphelins)
- Une **chronologie** des opérations
- Une vue **Git** du dépôt local

### Windows — sans terminal (mode simple)

**Pour ouvrir :**
1. Double-cliquez sur `Ouvrir Second Brain.vbs`
2. Patientez quelques secondes
3. Votre navigateur s'ouvre tout seul sur votre base de connaissances

Aucun terminal noir ne s'affiche. Il n'y a aucune commande à taper.

**Pour fermer :**
Double-cliquez sur `Fermer Second Brain.vbs`. Vous pouvez ensuite fermer l'onglet de votre navigateur.

**Si rien ne s'ouvre :**
- Vérifiez que vous avez bien double-cliqué sur le fichier « Ouvrir »
- Si Windows demande avec quel programme ouvrir le fichier, choisissez « Microsoft Windows Based Script Host » (wscript.exe)
- Sinon, demandez de l'aide à la personne qui vous a donné ce dossier

### Avec Python

```bash
python app/serve.py
```

Options :
```bash
python app/serve.py --port 8765   # port fixe
python app/serve.py --no-browser  # afficher l'URL sans ouvrir le navigateur
python app/serve.py --no-build    # servir le snapshot existant
```

Pour actualiser après des changements :

```bash
python app/build.py
```

### Pour un autre projet

Copiez le dossier `app/` dans ce projet, puis double-cliquez sur `app/Ouvrir Second Brain.vbs` dans ce nouveau projet (ou lancez `python app/serve.py` depuis la racine du nouveau projet).

Chaque instance utilise exclusivement le `wiki/` et le `.git/` situés à côté de son propre dossier `app/`. Plusieurs instances peuvent tourner en même temps.

Voir [app/README.md](app/README.md) pour les détails techniques.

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
- Copiez tout ce dossier pour créer un nouveau second brain pour un autre projet

## Réutiliser ce template

Pour créer un nouveau second brain :

1. Copiez tout ce dossier, y compris `app/`
2. Renommez-le
3. Commencez à ajouter des sources dans `raw/`
4. Ouvrez une session Vibe et commencez à ingérer
5. Lancez `python app/serve.py` dans le nouveau dossier

Pour un Second Brain existant créé sans l'app, copiez uniquement le dossier `app/` dans sa racine.
