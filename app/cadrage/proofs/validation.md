# Rapport de validation de l’application

- **Date :** 2026-12-29
- **Périmètre :** `app/`, lanceurs Windows, tests, cadrage et guides racine.
- **Résultat :** 34 tests automatisés réussis, cycle réel d’ouverture/fermeture validé, contrôles HTTP et protections Git réussis.

## 1. Compilation du snapshot réel

Depuis la racine du Second Brain :

```bash
python app/build.py
```

Résultat lors du contrôle final :

```text
Second Brain : secondBrain
Wiki : 6 pages, 20 liens, 0 alertes
Chronologie : 1 opérations
Git : main, 3 commits
Snapshot : app/data/snapshot.js
```

Le wiki contient à cette date six pages de démonstration fournies dans `wiki/`, clairement identifiées comme fictives par leurs auteurs. L’application ne les fabrique pas : elle compile le contenu réel du dossier. Les fixtures de test restent dans des répertoires temporaires séparés. Le nombre de changements Git évolue avec les fichiers en cours de validation et n’est pas figé dans ce rapport. Les chemins `raw/` sont exclus du status et des diffs compilés.

## 2. Tests Python — 21 réussis

```bash
python -m unittest discover -s app/tests -v
```

### Compilation et isolation — 13 tests

`app/tests/test_build.py` vérifie :

- le wiki vide et Git indisponible ;
- le frontmatter, y compris les listes YAML non indentées ;
- les wikilinks, embeds, citations, relations et synthèses ;
- les noms de fichiers à points et les chemins relatifs ;
- les liens cassés, ambigus et orphelins ;
- les types personnalisés normalisés en `unknown` et signalés ;
- `wiki/index.md`, `wiki/log.md` et le score de santé ;
- les contradictions uniquement lorsqu’elles sont explicites ;
- l’isolation de deux Second Brains ;
- l’échappement des balises `</script>` et l’écriture atomique ;
- un vrai dépôt Git temporaire, son commit racine et l’exclusion de `raw/` ;
- une vraie fusion comparée à son premier parent ;
- une erreur Git tardive qui ne bloque pas le snapshot wiki ;
- le refus d’un dépôt Git parent.

### Lanceurs Windows — 2 tests

`app/tests/test_launcher.py` vérifie :

- les styles de fenêtre masquée, la portabilité des scripts et l’exclusion Git des fichiers d’exécution ;
- un vrai double-clic dans un projet temporaire dont le chemin contient un espace ;
- le démarrage masqué, une réponse HTTP 200 et la création de `server.ini` ;
- la réouverture sur le même PID et la même URL ;
- la fermeture cibée, la suppression du fichier d’état et l’indisponibilité HTTP.

Le navigateur et les boîtes de dialogue sont désactivés uniquement pendant ce test automatisé.

### Deux serveurs réels — 1 test

`app/tests/test_serve.py` lance deux instances temporaires et vérifie les ports distincts, l’isolation des snapshots, le contenu de `server.ini`, les en-têtes de sécurité, la CSP, les réponses 404 pour les chemins privés et 403 pour un `Host` étranger.

### Structure statique — 5 tests

`app/tests/test_static.py` vérifie les références HTML et Markdown, les cinq vues, l’ordre des scripts, les cinq liens de navigation et iframes, les accolades CSS, ainsi que l’absence d’API réseau et des anciennes constantes codées en dur.

Résultat consolidé :

```text
Ran 21 tests
OK
```

## 3. Tests JavaScript — 13 réussis

```bash
node --test app/tests/test_frontend.js
node --check app/assets/core.js
node --check app/assets/app.js
node --check app/assets/git.js
```

`app/tests/test_frontend.js` couvre le rendu Markdown sans injection, les wikilinks dans les URL, les embeds, les liens relatifs et ambigus, les noms à points, les filtres accentués, la recherche Git, les layouts déterministes, les types `unknown`, la recherche locale, les dates UTC et le contrat du snapshot avec exclusion de `raw/`.

Résultat consolidé :

```text
tests 13
pass 13
fail 0
```

Les trois fichiers JavaScript passent `node --check`. Les fichiers Python passent `python -m py_compile`.

## 4. Cycle réel du raccourci et contrôle HTTP

Le fichier racine `Ouvrir Second Brain.vbs` a été exécuté avec Windows Script Host. Pour automatiser le contrôle sans ouvrir d’onglet ni afficher de message, seul le test utilisait :

```bash
SECOND_BRAIN_NO_BROWSER=1 wscript //nologo "Ouvrir Second Brain.vbs"
```

URL attribuée pendant le contrôle final : `http://127.0.0.1:34643/index.html`.

Résultats :

```text
200 index.html
200 provenance.html
200 sante.html
200 chronologie.html
200 git.html
200 assets/styles.css
200 assets/core.js
200 assets/app.js
200 assets/git.js
200 data/snapshot.js
200 cadrage/proofs/maquettes.html
200 cadrage/README.md
404 wiki/index.md
404 .git/config
404 raw/
403 Host: evil.example
```

Le snapshot servi a été relu indépendamment : **6 pages, 20 liens, 1 opération et 3 commits**. La CSP contient `connect-src 'none'`. Les tests ont également vérifié qu’une seconde ouverture réutilise le même PID. `Fermer Second Brain.vbs` a ensuite arrêté le processus, supprimé `server.ini` et rendu l’URL indisponible. Aucun serveur ne reste actif.

En usage normal, sans la variable de test, le même fichier ouvre le navigateur par défaut et affiche seulement une courte notification de démarrage.

## 5. Contrôles Git et intégrité

```bash
git diff --check
git status --short -- raw wiki
git check-ignore -v app/data/snapshot.js app/data/server.ini app/data/server.log
git check-attr eol -- app/cadrage/proofs/manifest.sha256
```

Résultats :

- `git diff --check` : aucune erreur pour les modifications suivies ;
- scan des espaces finaux sur les fichiers livrés : OK ;
- `git status --short -- raw wiki` : aucune sortie ; les pages ajoutées externement dans `wiki/` sont préservées ;
- `app/.gitignore` ignore `snapshot.js`, `server.ini` et `server.log` ;
- `app/.gitattributes` impose `eol: lf` au manifeste.

Aucun commit, `fetch`, `pull` ou `push` n’a été créé par cette session ; le commit externe présent dans l’historique est préservé.

## 6. Revue indépendante et correctifs

Une revue en lecture seule avait conclu à **aucun blocker**, puis identifié un point majeur et plusieurs cas limites. Les corrections ont été testées : erreurs Git non bloquantes, échecs de log/diff explicites, noms à points, embeds, listes YAML non indentées, types personnalisés, injection de wikilinks dans les attributs, exclusion de `raw/`, fusions par premier parent, validation `Host`, CSP et champs Git manquants.

Le mode `-m --first-parent` a été rejeté après un test comparatif réel : il produisait encore les deux diffs. Le mode explicite `parent → commit` est retenu et couvert par un test de fusion. Une revue de suivi n’a trouvé aucun blocker ou major logiciel restant. Les limites résiduelles sont documentées dans `architecture.md` section 8.

## 7. Preuve visuelle et réserve de validation

[Ouvrir la planche des cinq vues](maquettes.html). Elle intègre les vraies pages dans des iframes et propose des liens directs ; ce sont des aperçus en direct, pas des captures simulées.

**Réserve explicite :** aucun navigateur pilotable ni outil de capture n’est disponible dans cette session. Les tests valident les moteurs, les données, la structure, les lanceurs et HTTP, mais ne constituent pas un click-through DOM ni une validation visuelle automatisée. L’ouverture du navigateur par `ShellExecute` est standard Windows, mais son rendu visuel n’est pas inspecté automatiquement. Aucune capture d’écran n’est revendiquée.

## 8. Manifeste SHA-256

Le manifeste couvre les fichiers de `app/`, les tests, le cadrage, le `README.md` racine, `LISEZ-MOI.txt` et les deux raccourcis VBS racine. Il exclut le manifeste lui-même, `snapshot.js`, `server.ini`, `server.ini.tmp`, `server.log` et les caches Python.

Régénération depuis la racine :

```bash
{
  find app -type f \
    ! -path 'app/cadrage/proofs/manifest.sha256' \
    ! -path 'app/data/snapshot.js' \
    ! -path 'app/data/server.ini' \
    ! -path 'app/data/server.ini.tmp' \
    ! -path 'app/data/server.log' \
    ! -path '*/__pycache__/*' \
    ! -name '*.pyc' \
    -print0
  printf '%s\0' 'README.md' 'LISEZ-MOI.txt' 'Ouvrir Second Brain.vbs' 'Fermer Second Brain.vbs'
} | sort -z | xargs -0 sha256sum -b > app/cadrage/proofs/manifest.sha256

sha256sum -c app/cadrage/proofs/manifest.sha256
```

Résultat du contrôle final : toutes les entrées du manifeste rapportent `OK`.
