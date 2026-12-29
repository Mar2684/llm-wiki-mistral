# Dossier de cadrage — Second Brain / LLM Wiki

- **Date de cadrage :** 2026-12-28
- **Statut :** application locale fonctionnelle ; direction visuelle validée et conservée.

## Objet

Ce dossier est la **source de vérité** de l’application de visualisation du LLM Wiki. Il définit l’architecture, les cinq vues, le contrat de données, les interactions et les critères de non-régression.

L’application n’utilise plus de données de démonstration :

- la vue par défaut est le **graphe global** ;
- le squelette des panneaux est conservé ;
- la direction visuelle reste une **planche technique éditoriale / atlas de connaissances** ;
- les pages proviennent du `wiki/` voisin du dossier `app/` ;
- la vue **Suivi Git** présente un snapshot réel du dépôt local, sans commande distante.

## Architecture multi–Second Brain

Le choix retenu est **une application autonome par Second Brain**, pas une application centrale. Copier `app/` dans un autre projet crée une instance isolée qui lit uniquement le `wiki/` et le `.git/` de ce projet. Plusieurs instances peuvent être lancées simultanément sur des ports automatiques différents.

Voir [l’architecture détaillée](architecture.md) pour les frontières, le flux de données et les règles d’isolation.

## Livrables

- [Guide de lancement et d’installation](../README.md)
- [Mode simple pour Windows](../../LISEZ-MOI.txt)
- [Spécification fonctionnelle et visuelle](specification.md)
- [Architecture multi-instance](architecture.md)
- [Vue globale](../index.html) — page par défaut
- [Provenance](../provenance.html)
- [Santé du wiki](../sante.html)
- [Chronologie](../chronologie.html)
- [Suivi Git](../git.html)
- [Planche de preuves des vues](proofs/maquettes.html)
- [Rapport de validation](proofs/validation.md)
- [Manifeste SHA-256](proofs/manifest.sha256)

## Arborescence

```text
secondBrain/
├── Ouvrir Second Brain.vbs  # Double-clic sans terminal
├── Fermer Second Brain.vbs  # Arrêt sans terminal
├── LISEZ-MOI.txt            # Mode simple pour Windows
└── app/
    ├── Ouvrir Second Brain.vbs  # Lanceur portable
    ├── Fermer Second Brain.vbs
    ├── index.html          # Graphe global, page par défaut
    ├── provenance.html     # Sources → concepts/entités → synthèses
    ├── sante.html          # Audit structurel calculé
    ├── chronologie.html    # Entrées réelles de wiki/log.md
    ├── git.html            # État et commits réels du dépôt local
    ├── build.py            # Compile wiki + Git en data/snapshot.js
    ├── serve.py            # Recompile et sert uniquement app/ sur loopback
    ├── start.bat           # Lancement Windows
    ├── start.sh            # Lancement Git Bash / Linux / macOS
    ├── assets/
    │   ├── styles.css      # Design system validé
    │   ├── core.js         # Moteur pur : liens, graphe, recherche, Markdown
    │   ├── app.js          # Navigation et vues du wiki
    │   └── git.js          # Vue du snapshot Git réel
    ├── data/
    │   ├── snapshot.js     # Généré localement, ignoré par Git
    │   ├── server.ini      # PID/port/URL, généré et ignoré
    │   └── server.log      # Journal sans console, ignoré
    ├── tests/              # Tests Python et Node, sans dépendance
    └── cadrage/
        ├── README.md
        ├── specification.md
        ├── architecture.md
        └── proofs/
            ├── maquettes.html
            ├── validation.md
            └── manifest.sha256
```

## Lancer cette instance

**Sans terminal sous Windows :** double-cliquer sur `Ouvrir Second Brain.vbs` à la racine, ou sur `app/Ouvrir Second Brain.vbs` après copie du seul dossier `app/`. Pour fermer, double-cliquer sur `Fermer Second Brain.vbs`.

Alternative technique, depuis la racine du Second Brain :

```bash
python app/serve.py
```

Pour seulement régénérer les données :

```bash
python app/build.py
```

Le snapshot est un instantané, pas un flux temps réel. Après une compilation manuelle, recharger le navigateur. Le lancement de `serve.py` recompile automatiquement.

## Décisions non régressives

1. Ne pas changer la structure générale : barre latérale, en-tête, panneau principal et panneau de détail.
2. Conserver le graphe global comme première vue.
3. Conserver la palette, les formes, les angles droits et la typographie définis dans `app/assets/styles.css`.
4. Ne pas réintroduire de dégradés, d’ombres douces, de glassmorphism ou de cartes arrondies « dashboard IA ».
5. Ne jamais modifier `raw/`, `wiki/` ou `.git/`. `raw/` n’est pas parcouru par le compilateur et ses chemins sont exclus des status et diffs Git.
6. Lire les pages Markdown, leur frontmatter, les wikilinks, `wiki/index.md` et `wiki/log.md` pour produire les données.
7. Ne présenter comme réelles que les données présentes dans le snapshot ; les états vides et indisponibles sont explicites.
8. Ne faire aucune commande Git distante et exiger que le Second Brain soit la racine de son propre dépôt.
9. Ne simuler aucune réponse LLM : « Demander au wiki » effectue une recherche locale et renvoie vers les pages citables.
10. Servir uniquement `app/` sur `127.0.0.1`, jamais `raw/`, `wiki/` ou `.git/`, avec validation de `Host` et CSP `connect-src 'none'`.
11. Conserver l’isolation entre instances : aucun registre central, aucun partage de snapshot.
12. Régénérer `app/data/snapshot.js` après changement du wiki ou de Git ; ce fichier généré est ignoré par Git.
13. Ne jamais laisser une erreur Git bloquer le snapshot wiki ; afficher une indisponibilité explicite et conserver les données wiki.
14. Conserver l’ouverture et la fermeture par double-clic sans terminal sous Windows ; les fichiers `server.ini` et `server.log` restent ignorés par Git.

## Preuves

La planche `proofs/maquettes.html` intègre les cinq vraies pages dans des iframes et fournit des liens directs. Le rapport `proofs/validation.md` consigne les tests Python, Node, HTTP, l’isolation multi-instance et les limites de validation visuelle. Le manifeste SHA-256 couvre les fichiers sources livrés, hors manifeste lui-même et hors fichiers d’exécution générés (`snapshot.js`, `server.ini`, `server.log`).

Les captures d’écran ne sont pas incluses : aucun outil de capture navigateur n’est disponible dans cette session. Aucune validation visuelle automatisée n’est revendiquée.
