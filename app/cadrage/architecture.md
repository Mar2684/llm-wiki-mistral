# Architecture — application Second Brain

- **Date :** 2026-12-28
- **Statut :** architecture implémentée dans l’application locale.

## 1. Décision : une application autonome par Second Brain

Le produit retenu est une **petite application locale par projet**, et non une application centrale qui agrège plusieurs bases.

| Critère | Choix retenu | Raison |
|---|---|---|
| Isolation | Une racine de projet par instance | Aucun mélange de pages, de sources ou d’historique Git |
| Lancement | `python app/serve.py` dans chaque Second Brain | Chaque base reste indépendante et portable |
| Ports | Attribution automatique d’un port libre | Plusieurs instances peuvent fonctionner simultanément |
| Données | Un snapshot propre à chaque instance | Aucun registre central et aucune synchronisation implicite |
| Dépendances | Python standard, Git et navigateur | Aucun framework, paquet Python ou service externe |

Pour créer une autre instance, copier le dossier `app/` dans un autre Second Brain puis double-cliquer sur `app/Ouvrir Second Brain.vbs` sous Windows, ou lancer son propre `serve.py`. Les instances ne se découvrent pas entre elles et ne partagent aucun état.

## 2. Racine et frontières

`build.py` et `serve.py` résolvent la racine ainsi :

```text
<second-brain>/
├── Ouvrir Second Brain.vbs   # raccourci racine, sans terminal
├── Fermer Second Brain.vbs   # arrêt ciblé, sans terminal
├── app/
│   ├── Ouvrir Second Brain.vbs  # lanceur portable copié avec app/
│   ├── Fermer Second Brain.vbs
│   ├── build.py
│   ├── serve.py
│   └── data/
│       ├── snapshot.js      # généré, ignoré par Git
│       ├── server.ini       # PID/port/URL, généré et ignoré
│       └── server.log       # journal sans console, ignoré
├── raw/                   # immutable, exclu des snapshots Git
├── wiki/                  # lu en lecture seule par build.py
└── .git/                  # lu en lecture seule par build.py
```

La racine est `Path(__file__).resolve().parent.parent`. Une instance ne peut donc pas lire le wiki d’un autre projet par configuration implicite. Le suivi Git est considéré comme disponible uniquement si la racine du Second Brain est aussi la racine du dépôt Git ; cette contrainte évite d’afficher l’historique d’un dépôt parent étranger au projet.

## 3. Flux de données

```text
wiki/**/*.md + wiki/index.md + wiki/log.md + Git local
                          │
                          ▼
                     app/build.py
                          │
                          ▼
              app/data/snapshot.js (généré)
                          │
                          ▼
       HTML / CSS / JavaScript — cinq vues statiques
```

Le navigateur ne fait aucun `fetch` et n’appelle aucune API. Le snapshot est chargé par une balise `<script>`, ce qui permet aussi l’ouverture directe de `app/index.html` après génération.

`serve.py` régénère le snapshot au démarrage, puis sert **uniquement le dossier `app/`** sur `127.0.0.1`. Ni `raw/`, ni `wiki/`, ni `.git/` ne sont exposés par le serveur HTTP. Seuls les en-têtes `Host` `127.0.0.1` et `localhost` sont acceptés ; les autres reçoivent une réponse 403. Une CSP impose `connect-src 'none'` et limite scripts, styles, frames et formulaires à la même origine.

### Ouverture sans terminal sous Windows

```text
Double-clic → raccourci VBS racine → lanceur VBS dans app/
             → pyw/pythonw masqué → serve.py → data/server.ini
             → navigateur par défaut
```

Le lanceur réutilise le PID et l’URL du fichier `server.ini` si le processus correspond toujours à ce projet. Sinon, il démarre `serve.py` avec le style de fenêtre masqué (`0`), attend le fichier d’état puis ouvre le navigateur. Le script de fermeture vérifie le PID **et** la ligne de commande avant `taskkill`, puis supprime le fichier d’état. `server.ini` et `server.log` sont ignorés par Git. Une variable `SECOND_BRAIN_NO_BROWSER=1`, réservée aux tests, désactive le navigateur et les boîtes de dialogue.

## 4. Contrat du snapshot

Le fichier généré affecte `window.SECOND_BRAIN_SNAPSHOT` avec :

- `project` : nom, racine logique et date de génération UTC ;
- `wiki.pages` : identité, type, frontmatter, chemin relatif, résumé et contenu Markdown ;
- `wiki.edges` : citations, relations, synthèses et contradictions explicitement signalées ;
- `wiki.issues` : liens cassés, orphelins, pages sans source, pages absentes de l’index et métadonnées manquantes ;
- `wiki.operations` : entrées datées extraites de `wiki/log.md` ;
- `wiki.stats` : compteurs calculés, jamais saisis dans le HTML ;
- `git` : branche, état, upstream, commits, fichiers et statistiques de diff hors `raw/`, scope explicite, ou un état d’indisponibilité qui ne bloque pas la partie wiki.

Le snapshot est un **instantané**, pas une connexion temps réel. Pour l’actualiser : `python app/build.py`, ou relancer `python app/serve.py`.

## 5. Règles fonctionnelles

1. `raw/` reste immutable et n’est pas parcouru par le compilateur.
2. `wiki/` et `.git/` sont uniquement lus ; aucune commande Git ne modifie le dépôt.
3. Les wikilinks Obsidian sont résolus par titre, nom de fichier et chemin relatif.
4. Le frontmatter `type`, `created`, `sources` et `related` alimente les métadonnées et les relations.
5. `wiki/index.md` sert à contrôler la couverture du catalogue ; `wiki/log.md` alimente la chronologie.
6. Les contradictions ne sont pas inventées : seules les mentions explicites dans le Markdown sont remontées. L’audit sémantique par LLM reste hors périmètre.
7. « Demander au wiki » ouvre une recherche locale dans les pages ; aucune réponse LLM n’est simulée.
8. Git ne fait ni `fetch`, ni `pull`, ni `push`. L’avance/retard est affiché seulement si un upstream local est configuré.
9. Toute erreur de lecture Git est convertie en état indisponible explicite ; elle n’empêche jamais la génération de la partie wiki.
10. Les chemins `raw/` sont exclus du status et des diffs. Les fusions sont comparées explicitement à leur premier parent pour éviter les doubles comptages.
11. Les types personnalisés sont normalisés en `unknown` et signalés. Les embeds Obsidian sont résolus comme des liens, sans prévisualisation de média.
12. Sous Windows, l’ouverture et la fermeture doivent rester accessibles par double-clic sans terminal visible. Les fichiers d’état d’exécution ne sont jamais versionnés.

## 6. Non-régression visuelle

Le graphe global reste la page par défaut. La barre latérale, l’en-tête, le panneau principal et le panneau de détail sont conservés. La palette, les angles droits, les filets, les formes de nœuds et la typographie éditoriale restent ceux de `assets/styles.css`.

Les compteurs, libellés de démonstration et données fictives sont supprimés des vues : ils sont remplacés par les valeurs du snapshot ou par des états vides explicites.

## 7. Modèle de menace

- Le serveur écoute uniquement sur loopback et valide l’en-tête `Host` pour limiter le DNS rebinding. Il ne doit jamais être exposé sur une interface publique.
- Le snapshot contient le contenu intégral du wiki et des métadonnées Git hors `raw/`. Toute personne pouvant accéder à l’URL locale peut le lire ; il n’y a pas d’authentification multi-utilisateur.
- `raw/`, `wiki/` et `.git/` n’ont aucune route HTTP. Les chemins `raw/` sont également exclus des status et diffs compilés.
- Le Markdown est échappé, les wikilinks sont isolés par jetons avant rendu et les fermetures de script sont neutralisées dans le snapshot. Les seuls liens sortants rendus sont en HTTP(S), activés par l’utilisateur.
- La fermeture automatique ne tue un processus qu’après correspondance du PID et de la ligne de commande avec le `serve.py` du projet ; un PID réutilisé par un autre programme n’est pas tué.
- La CSP bloque les connexions réseau du frontend. Un processus local malveillant disposant des mêmes privilèges que l’utilisateur reste hors du modèle de menace.

## 8. Limites connues

- Le layout global reste synchrone et quadratique ; le nombre d’itérations diminue pour les grands graphes et la recherche est temporisée à 120 ms, mais une très grande base peut rester lente.
- Les embeds sont des liens cliquables, pas des prévisualisations de fichiers ou de médias.
- La normalisation Unicode de Python (`casefold`) et du navigateur (`toLowerCase`) peut différer sur quelques caractères rares. Les cibles ambiguës sont signalées plutôt que résolues arbitrairement.
- Le snapshot n’est pas temps réel, l’audit sémantique LLM reste externe et la preuve de cette session ne comprend pas de click-through dans un navigateur pilotable.
- Les lanceurs VBS nécessitent Windows Script Host, disponible sur le poste validé. Si cette fonctionnalité Windows est absente, l’alternative reste `python app/serve.py`.
