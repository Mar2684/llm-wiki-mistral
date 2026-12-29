# Spécification — application locale LLM Wiki

## 1. Intention

Fournir une interface professionnelle, claire et originale pour explorer la base de connaissance structurée par LLM d’un Second Brain. L’interface doit évoquer une **planche technique éditoriale / atlas de connaissances**, pas un dashboard générique.

La direction validée reste une **planche technique éditoriale / atlas de connaissances**.

## 2. Périmètre fonctionnel

- Frontend statique en HTML, CSS et JavaScript, sans framework ni paquet à installer.
- Aucun `fetch`, aucune API et aucun appel à un service externe dans le frontend.
- Compilation locale avec Python standard et Git : `python app/build.py`.
- Serveur statique local facultatif : `python app/serve.py`, limité à `app/` sur `127.0.0.1`.
- Sous Windows, ouverture et fermeture par double-clic sur les fichiers VBS, avec Python masqué et aucun terminal visible.
- **Une application autonome par Second Brain** ; aucune centralisation des bases.
- Données réelles extraites du projet voisin ; aucune donnée fictive de démonstration.
- Lecture seule de `wiki/` et `.git/` ; `raw/` reste immutable, sans lecture directe et avec exclusion de ses chemins dans les status et diffs Git.
- Snapshot chargé par `<script src="data/snapshot.js">`, également compatible avec une ouverture directe après compilation.
- Le snapshot est ignoré par Git et doit être régénéré après changement des sources de données.

## 3. Architecture et isolation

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
       core.js → app.js / git.js → cinq pages HTML
```

La racine du projet est déduite de `Path(__file__).resolve().parent.parent`. Une instance ne lit pas les autres projets. Pour un nouveau Second Brain, copier le dossier `app/` et double-cliquer sur `app/Ouvrir Second Brain.vbs`, ou lancer son propre `serve.py`.

`serve.py` choisit un port libre par défaut, ce qui permet plusieurs instances simultanées. Il ne sert que le dossier `app/`, accepte seulement les hôtes `127.0.0.1` et `localhost`, et applique une CSP avec `connect-src 'none'`. Il écrit `data/server.ini` (PID, port, URL, racine) pour les lanceurs VBS ; ce fichier et `server.log` sont ignorés par Git. Le suivi Git est disponible seulement si la racine du Second Brain est également la racine du dépôt Git ; un dépôt parent n’est jamais affiché à la place.

Détails et modèle de menace : [architecture.md](architecture.md).

## 4. Architecture de l’interface

### Squelette conservé

```text
Barre latérale
├── nom du projet et mention « instance locale »
├── navigation des cinq vues avec compteurs calculés
├── filtres par type de page, d’opération ou de commit
└── état du snapshot et action « Demander au wiki »

En-tête
├── titre de la vue
├── description courte
├── recherche
└── mention d’instance locale

Espace de travail
├── panneau principal : graphe, chronologie ou historique Git
└── panneau latéral : détail, audit ou synthèse d’activité
```

### Vues

| Vue | Fichier | Source de données | Fonction |
|---|---|---|---|
| Vue globale | `app/index.html` | `wiki.pages`, `wiki.edges` | Graphe global interactif de toutes les pages |
| Provenance | `app/provenance.html` | types et arêtes citation/synthèse | Couches sources → concepts/entités → synthèses |
| Santé du wiki | `app/sante.html` | `wiki.issues`, `wiki.stats` | Liens cassés, ambiguïtés, orphelins, sources et métadonnées |
| Chronologie | `app/chronologie.html` | `wiki.operations` | Frise des opérations datées de `wiki/log.md` |
| Suivi Git | `app/git.html` | `git` | Branche, changements, upstream local, commits et diffs |

## 5. Direction visuelle

### Principes

- Papeterie technique plutôt que interface de tableau de bord.
- Angles droits et bordures d’encre.
- Accent orange signal ; bleu réservé aux entités et liens de synthèse.
- Typographie éditoriale et monospace pour les métadonnées.
- Grille fine dans le graphe, comme une planche de recherche.
- Pas de dégradés, ombres douces, glassmorphism ou cartes arrondies génériques.

### Jetons de couleur

| Jeton | Valeur | Usage |
|---|---|---|
| `--paper` | `#f1f0e9` | Fond général papier |
| `--panel` | `#fffef9` | Panneaux et surfaces |
| `--canvas` | `#f8f7f1` | Fond du graphe |
| `--ink` | `#171717` | Encre, bordures et barre latérale |
| `--accent` | `#ff4f00` | Orange signal, actions et concepts |
| `--blue` | `#2457ff` | Entités et liens de synthèse |
| `--source` | `#d9a400` | Sources |
| `--danger` | `#d92d20` | Contradictions et alertes |
| `--success` | `#087f5b` | États sains |

### Typographies

- Titres et textes : `Arial`, `Helvetica Neue`, `Helvetica`, sans-serif.
- Métadonnées : `IBM Plex Mono`, `Courier New`, `Courier`, monospace.
- Aucun chargement de police externe.

### Langage graphique

| Type de page | Forme | Couleur |
|---|---|---|
| Concept | Carré compact | Orange |
| Entité | Cercle | Bleu |
| Source | Rectangle clair | Jaune pâle et encre |
| Synthèse | Rectangle large | Encre noire |
| Page orpheline | Contour pointillé | Rouge |

| Type de lien | Représentation |
|---|---|
| Citation / provenance | Orange pointillé |
| Relation | Gris |
| Lien de synthèse | Bleu |
| Contradiction explicite | Rouge pointillé |

## 6. Contrat de données

`build.py` affecte `window.SECOND_BRAIN_SNAPSHOT` dans `data/snapshot.js` :

- `schemaVersion` et `generatedAt` UTC ;
- `project` : nom et racine logique `.` ;
- `wiki.pages` : id, titre, type, `created`, chemin, frontmatter, résumé, contenu Markdown, liens entrants/sortants, sources et état d’indexation ;
- `wiki.edges` : `citation`, `relation`, `synthesis` ou `contradiction` ;
- `wiki.issues` : identifiant stable, sévérité, titre, description et page concernée ;
- `wiki.operations` : date, titre, type, détails et pages affectées ;
- `wiki.stats` : compteurs et score calculés ;
- `git` : disponibilité, branche, état, changements, upstream, remote, commits et `scope` précisant l’exclusion de `raw/` et la comparaison des fusions au premier parent ;
- `warnings` : limitations explicitement portées à l’utilisateur.

Le JSON est sérialisé dans un script avec échappement des fermetures `</script>` et des séparateurs U+2028/U+2029. Le contenu Markdown est échappé avant rendu HTML.

## 7. Règles de compilation du wiki

1. Parcourir les Markdown de `wiki/`, hors `index.md`, `log.md` et fichiers cachés.
2. Lire le sous-ensemble YAML des templates : scalaires, listes en ligne et listes à puces indentées ou non pour `type`, `created`, `sources`, `related`, `source` et `title`.
3. Déduire le type du dossier si le frontmatter ne le fournit pas ; normaliser tout type personnalisé en `unknown` et signaler les métadonnées inconnues ou datées avec un placeholder.
4. Résoudre les wikilinks et embeds par chemin, nom de fichier complet — points compris — ou titre. Ne jamais arbitrer arbitrairement une cible ambiguë.
5. Orienter les citations de la source vers la page qui la cite et les liens de synthèse vers la synthèse.
6. Utiliser `wiki/index.md` pour mesurer la couverture du catalogue.
7. Extraire de `wiki/log.md` les entrées `## [AAAA-MM-JJ] TYPE | Titre`, leurs détails et pages affectées. Ignorer le placeholder `YYYY-MM-DD`.
8. Ne détecter une contradiction que si une ligne contenant un wikilink mentionne explicitement « contradiction », « contredit » ou « conflit ».

### Audit structurel

L’audit calcule les liens cassés, liens ambigus, pages orphelines, pages sans source résolue, absences de l’index et métadonnées manquantes. Il ne prétend pas détecter les contradictions sémantiques implicites.

Le score part de 100 et applique les pénalités suivantes, avec plancher à 0 : lien cassé 6, lien ambigu 8, orphelin 5, source manquante 4, absence d’index 2, métadonnée 2, contradiction explicite 10, index absent 5. Il vaut `null` si le wiki ne contient aucune page.

## 8. Règles Git

- Commandes locales en lecture seule : état, branche, log, lignée, diff-tree, upstream et remote.
- Trente commits maximum par défaut, configurable avec `--commits`.
- Fichiers et additions/suppressions extraits avec `git diff-tree`, en excluant les chemins `raw/` ; le scope est affiché dans la vue.
- Commit initial comparé à sa racine ; autres commits et fusions comparés explicitement à leur premier parent, sans double comptage.
- Type déduit du préfixe Conventional Commits ; `other` si absent.
- Avance/retard affiché seulement si un upstream local est configuré.
- Aucun `fetch`, `pull`, `push` ou autre mutation.
- Dépôt parent refusé pour préserver l’isolation du Second Brain.
- Toute exception ou erreur de lecture Git produit un état indisponible explicite sans empêcher le snapshot wiki. Un dépôt sans commit reste un état Git valide et vide.

## 9. Interactions spécifiées

- Recherche textuelle dans les pages, opérations ou commits ; saisie des pages temporisée à 120 ms.
- Filtres par type de page, type d’opération et type de commit.
- Clic ou clavier sur un nœud pour le sélectionner et ouvrir son détail.
- Lecture de la page Markdown dans une boîte de dialogue, avec wikilinks et embeds cliquables, sans injection dans les attributs HTML.
- Panneau de détail avec résumé, métadonnées, connexions et sources.
- Zoom avant/arrière, recentrage (`F`) et affichage/masquage des labels ; raccourcis désactivés avec Ctrl/Cmd/Alt et dans les champs ou boutons.
- Alertes de santé cliquables et reliées au graphe.
- Filtrage de la chronologie et ouverture des pages affectées.
- Recherche Git dans messages, auteurs, hash et fichiers ; sélection et copie du hash complet.
- Consultation des changements non commités et des statistiques de diff.
- « Actualiser » copie `python app/build.py` ; il ne prétend pas recompiler dans le navigateur.
- Sous Windows, double-clic sur `Ouvrir Second Brain.vbs` pour démarrer ou rouvrir le navigateur sans terminal ; double-clic sur `Fermer Second Brain.vbs` pour arrêter uniquement le processus vérifié du projet.
- « Demander au wiki » effectue une recherche locale classée et affiche des extraits avec liens vers les pages. Aucune génération LLM n’est simulée.

## 10. États vides et limites

- Wiki vide : graphe et panneaux expliquent comment compiler le wiki puis le snapshot.
- Snapshot absent : commande de compilation affichée.
- Journal vide : format d’entrée attendu affiché.
- Git absent, dépôt parent ou erreur de lecture : raison affichée, aucun commit fictif et partie wiki conservée.
- Chemins `raw/` : exclus des changements et statistiques Git affichés.
- Contradictions implicites : non déduites automatiquement.
- Très grands graphes : layout synchrone approximatif avec nombre d’itérations réduit ; aucune promesse de fluidité illimitée.
- Données temps réel : non promises ; le snapshot doit être régénéré.
- Captures d’écran : non incluses si aucun outil de capture n’est disponible.

## 11. Critères de non-régression

- La vue globale reste la page d’accueil.
- Les cinq vues restent navigables.
- Le squelette des panneaux ne change pas.
- La palette et les formes validées restent identiques.
- Aucun compteur ou contenu fictif n’est codé en dur.
- Les données de chaque instance restent séparées.
- `raw/`, `wiki/` et `.git/` ne sont jamais modifiés.
- Le serveur n’expose que `app/`, valide `Host` et bloque les connexions réseau par CSP.
- Les tests et le manifeste sont mis à jour après toute modification livrée.
- Les lanceurs VBS restent portables avec `app/` et n’affichent aucun terminal sous Windows.
