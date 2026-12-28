# Spécification des maquettes — LLM Wiki

## 1. Intention

Créer une interface graphique professionnelle, claire et originale pour explorer une base de connaissance structurée par LLM. L’interface ne doit pas ressembler à un dashboard générique : elle doit évoquer une **planche technique éditoriale**, un atlas de connaissances lisible et navigable.

La direction validée est une **planche technique éditoriale / atlas de connaissances**.

## 2. Périmètre

- Maquettes statiques en HTML, CSS et JavaScript.
- Aucune dépendance externe, aucun framework et aucun appel réseau.
- Données de démonstration isolées dans `app/assets/app.js`.
- Aucune écriture dans `raw/` ou `wiki/`.
- La vue globale est la page d’entrée : `app/index.html`.

## 3. Architecture de l’interface

### Squelette conservé

```text
Barre latérale
├── marque et mention de démonstration
├── navigation des quatre vues
├── filtres par type
└── état local et action « Demander au wiki »

En-tête
├── titre de la vue
├── description courte
└── recherche

Espace de travail
├── panneau principal : graphe ou chronologie
└── panneau latéral : détail, audit ou synthèse d’activité
```

### Vues

| Vue | Fichier | Fonction |
|---|---|---|
| Vue globale | `app/index.html` | Graphe global de toutes les pages et relations |
| Provenance | `app/provenance.html` | Trajectoire sources → concepts/entités → synthèses |
| Santé du wiki | `app/sante.html` | Contradictions, orphelins et pages à compléter |
| Chronologie | `app/chronologie.html` | Frise des opérations d’ingestion, compilation et audit |

## 4. Direction visuelle

### Principes

- Papeterie technique plutôt que interface de tableau de bord.
- Angles droits et bordures d’encre.
- Un accent orange signal, avec un bleu réservé aux entités et aux liens de synthèse.
- Typographie éditoriale pour les titres et monospace pour les métadonnées.
- Grille fine dans le graphe, comme une planche de recherche.
- Pas de dégradés, d’ombres douces, de glassmorphism ou de cartes arrondies génériques.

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
- Métadonnées et labels techniques : `IBM Plex Mono`, `Courier New`, `Courier`, monospace.
- Aucun chargement de police externe.

### Formes et surfaces

- Panneaux : bordure `1px` d’encre, rayon `0`.
- Boutons : rectangles, libellés monospace en majuscules.
- Graphe : grille fine, liens orthogonaux et annotation `SECOND BRAIN / PLAN DE CONNAISSANCE`.
- Sélection : contour orange, sans ombre portée.

## 5. Langage graphique du wiki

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
| Contradiction | Rouge pointillé |

## 6. Interactions specifiées

- Recherche textuelle dans les pages ou les opérations.
- Filtres par type : concept, entité, source, synthèse.
- Clic ou clavier sur un nœud pour ouvrir son détail.
- Panneau de détail avec résumé, métadonnées, connexions et sources.
- Zoom avant, zoom arrière et recentrage.
- Affichage ou masquage des labels.
- Alertes de santé cliquables.
- Filtrage de la chronologie.
- Navigation entre les quatre vues.

Les actions qui nécessiraient un backend réel sont volontairement simulées par un message de maquette.

## 7. Données de démonstration

Les pages, sources, relations et alertes sont fictives et servent uniquement à montrer l’interface. Elles ne doivent pas être confondues avec le contenu actuel du wiki.

Une future version connectée devra :

1. lire les pages de `wiki/concepts/`, `wiki/entities/`, `wiki/sources/` et `wiki/synthesis/` ;
2. exploiter le frontmatter `type`, `created`, `sources` et `related` ;
3. résoudre les wikilinks Obsidian ;
4. utiliser `wiki/index.md` pour le catalogue ;
5. utiliser `wiki/log.md` pour la chronologie ;
6. conserver `raw/` comme source immutable.

## 8. Critères de non-régression

- La vue globale reste la page d’accueil.
- Les quatre vues restent navigables.
- Le squelette des panneaux ne change pas.
- La palette et les formes validées restent identiques.
- Les données de démonstration restent identifiables.
- Aucun fichier de `raw/` ou de `wiki/` n’est modifié par ces livrables.
