# Application Second Brain

Interface locale de visualisation d'un LLM Wiki. **Cada dossier `app/` appartient à un seul Second Brain.**

## Ouvrir sans terminal sous Windows

Double-cliquez sur **`Ouvrir Second Brain.vbs`** à la racine du projet. Patientez quelques secondes : le navigateur s'ouvre tout seul, sans terminal visible.

Pour fermer l'application, double-cliquez sur **`Fermer Second Brain.vbs`**. Le script vérifie le processus avant de l'arrêter.

Ces deux lanceurs sont aussi présents dans `app/` : lors de la copie de `app/` vers un autre Second Brain, double-cliquez sur `app/Ouvrir Second Brain.vbs` dans le nouveau projet. Le guide [LISEZ-MOI.txt](../LISEZ-MOI.txt) résume la procédure pour une personne non technique.

## Lancer cette instance

Depuis la racine du Second Brain :

```bash
python app/serve.py
```

Le lanceur :

1. compile le wiki et lit le dépôt Git local ;
2. génère `app/data/snapshot.js` ;
3. choisit un port libre sur `127.0.0.1` ;
4. ouvre le graphe global dans le navigateur.

Options :

```bash
python app/serve.py --port 8765   # port fixe
python app/serve.py --no-browser  # afficher l'URL sans ouvrir le navigateur
python app/serve.py --no-build    # servir le snapshot existant
```

Pour les utilisateurs techniques, `app\start.bat` reste disponible sous Windows. Sous Git Bash, Linux ou macOS : `bash app/start.sh`.

## Actualiser les données

L'interface affiche un instantané, pas un flux temps réel :

```bash
python app/build.py
```

Puis recharger la page. Le lancement normal de `serve.py` effectue déjà cette compilation.

## Utiliser une autre base pour un autre projet

Copier tout le dossier `app/` dans le Second Brain cible, puis lancer :

```bash
cd /chemin/vers/autre-second-brain
python app/serve.py
```

Ou, sans terminal, double-cliquez sur `app/Ouvrir Second Brain.vbs` dans le nouveau projet.

Chaque instance utilise exclusivement le `wiki/` et le `.git/` situés à côté de son propre dossier `app/`. Il n'y a ni compte central, ni liste de projets, ni partage de snapshot. Plusieurs instances peuvent tourner en même temps grâce aux ports automatiques.

## Sans serveur

Après `python app/build.py`, ouvrir directement `app/index.html`. Le fonctionnement hors serveur est limité aux fonctions natives du navigateur ; le lanceur local reste recommandé.

## Contrôles

```bash
python app/build.py
python -m unittest discover -s app/tests -v
node --test app/tests/test_frontend.js
node --check app/assets/core.js
node --check app/assets/app.js
node --check app/assets/git.js
```

## Limites volontaires

- Aucune écriture dans `raw/`, `wiki/` ou `.git/` ; les chemins `raw/` sont aussi exclus des status et diffs affichés.
- Aucune commande Git distante (`fetch`, `pull`, `push`).
- Une erreur Git rend la vue Git indisponible sans bloquer le snapshot wiki.
- Le serveur n'expose que `app/`, valide `Host` et applique une CSP `connect-src 'none'`.
- La recherche « Demander au wiki » est locale et ne simule pas de génération LLM.
- Les contradictions sémantiques non explicitées dans le Markdown ne sont pas déduites automatiquement.
- Les très grands graphes utilisent un layout synchrone approximatif.
- Le double-clic VBS nécessite Windows Script Host, disponible sur le poste validé. L'alternative technique reste `python app/serve.py`.
