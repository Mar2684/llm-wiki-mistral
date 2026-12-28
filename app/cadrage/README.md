# Dossier de cadrage — secondBrain / LLM Wiki

**Date de cadrage :** 2026-12-28  
**Statut :** direction visuelle validée, maquettes statiques livrées.

## Objet

Ce dossier conserve la décision de cadrage des maquettes de visualization du LLM Wiki :

- la vue par défaut est le **graphe global** ;
- le squelette des panneaux est conservé ;
- la direction visuelle est une **planche technique éditoriale / atlas de connaissances** ;
- les données visibles sont des **données de démonstration**, pas le contenu réel du wiki.

## Livrables

- [Spécification complète](specification.md)
- [Planche de preuves des maquettes](proofs/maquettes.html)
- [Rapport de validation](proofs/validation.md)
- [Manifeste SHA-256](proofs/manifest.sha256)

## Arborescence

```text
secondBrain/
└── app/
    ├── index.html          # Vue globale, page par défaut
    ├── provenance.html     # Sources → concepts/entités → synthèses
    ├── sante.html          # Contradictions, orphelins, alertes
    ├── chronologie.html    # Ingestions, compilations et audits
    ├── assets/
    │   ├── styles.css      # Design system validé
    │   └── app.js          # Données de démonstration et interactions
    └── cadrage/
        ├── README.md
        ├── specification.md
        └── proofs/
            ├── maquettes.html  # Planche visuelle intégrant les vraies pages
            ├── validation.md   # Commandes et résultats des contrôles
            └── manifest.sha256 # Empreintes des fichiers livrés
```

## Décisions non régressives

1. Ne pas changer la structure générale : barre latérale, en-tête, graphe et panneau de détail.
2. Conserver le graphe global comme première vue.
3. Conserver la palette et les formes définies dans `app/assets/styles.css`.
4. Ne pas réintroduire de dégradés, d’ombres douces, de glassmorphism ou de cartes arrondies “dashboard IA”.
5. Ne pas modifier `raw/` ou `wiki/` pour ces maquettes.
6. Toute future connexion au wiki doit partir des pages Markdown, de leur frontmatter, des wikilinks, de `wiki/index.md` et de `wiki/log.md`.

## Preuves

La planche `proofs/maquettes.html` intègre les quatre vraies pages dans des iframes et fournit des liens directs vers chacune. Le manifeste SHA-256 permet de vérifier que les fichiers livrés sont ceux qui ont été contrôlés. Les captures d’écran ne sont pas incluses : l’outil de capture n’est pas disponible dans cette session.
