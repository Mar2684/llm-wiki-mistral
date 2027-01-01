# secondBrain — LLM Wiki

Ce dossier est une **base de connaissances LLM Wiki**. Il contient les sources, les pages et les règles de ce projet ; il ne contient ni le code ni les lanceurs de l’application de consultation.

## Contenu du projet

```text
secondBrain/
├── llm-wiki/   # Tout le LLM Wiki est contenu ici
│   ├── raw/        # sources immuables, à ne pas modifier
│   ├── wiki/       # pages, index.md et log.md entretenus par le compilateur LLM
│   └── templates/  # modèles de pages
├── .vibe/      # skills et configuration Vibe du projet
└── AGENTS.md   # règles actives pour les agents
```

## Enrichir le wiki avec Vibe

Ouvrez **ce dossier** dans Vibe pour ajouter ou interroger ses connaissances :

- « Ingère le fichier « nom-du-fichier » dans llm-wiki/raw/ et ajoute-le au wiki. »
- « Qu’est-ce que X ? Cite les sources. »
- « Fais un check du wiki. »
- « Capture cette session en source. »

Vibe crée ou met à jour les pages dans `llm-wiki/wiki/`, le catalogue et le journal. Les sources de `llm-wiki/raw/` restent immuables.

## Consulter avec Second Brain 3.1.0

**Second Brain 3.1.0** est une application Windows native distincte pour explorer plusieurs LLM Wikis. Elle affiche l’interface dans une vraie fenêtre Windows avec WebView2, sans ouvrir de navigateur visible.

### Installer le package autonome

1. Téléchargez [SecondBrain-3.1.0-installer.zip](https://github.com/Mar2684/llm-wiki-mistral/releases/download/v3.1.0/SecondBrain-3.1.0-installer.zip).
2. Extrayez l’archive dans un dossier de votre choix.
3. Double-cliquez sur **Installer Second Brain.vbs** et confirmez seulement les imports éventuellement proposés.

Prérequis sur le poste :

| Élément | Nécessaire ? | Rôle |
|---|---:|---|
| Windows 10/11 x64 | Oui | Accueille la fenêtre native. |
| Python 3 sur `PATH` | Oui | Compile les pages et fait fonctionner le moteur local. |
| Microsoft Edge WebView2 Runtime | Oui | Affiche l’interface dans la fenêtre native. |
| .NET Runtime ou SDK | Non | Le runtime nécessaire est inclus dans le package. |
| Git | Facultatif | Affiche l’historique des projets qui utilisent Git. |
| Vibe | Facultatif | Ajoute et interroge les connaissances avec l’IA. |

L’installation est par utilisateur, sans élévation. Le programme est installé dans `%LOCALAPPDATA%\SecondBrain\app` ; le registre des projets, les snapshots et les journaux sont conservés dans `%LOCALAPPDATA%\SecondBrain\data`.

### Fonctionnalités

| Écran | Usage |
|---|---|
| **Vue globale** | Explorer les pages et leurs connexions ; c’est la vue par défaut. |
| **Provenance** | Suivre les sources vers les concepts, entités et synthèses. |
| **Santé du wiki** | Repérer les liens cassés, pages isolées et métadonnées manquantes. |
| **Chronologie** | Retrouver les opérations datées du wiki. |
| **Suivi Git** | Consulter la branche, les changements et les commits locaux si Git est disponible. |
| **Gérer les projets** | Ajouter, choisir ou retirer un dossier de la liste, sans supprimer ses fichiers. |

Le graphe permet de glisser-déplacer, zoomer avec la molette ou les boutons, ajuster toute la vue et recentrer la sélection. Les grands graphes utilisent une grille pour éviter les chevauchements et des labels adaptatifs.

### Utilisation au quotidien

- Choisissez le projet actif dans le menu **Second Brain actif**, ou ajoutez un dossier avec **Gérer les projets → Parcourir…** en sélectionnant le sous-dossier `llm-wiki/` de ce projet.
- Cliquez sur **Actualiser** après une modification du wiki : seul le projet actif est recompilé. L’affichage est un instantané, pas un flux temps réel.
- L’application ne réécrit ni `llm-wiki/raw/`, ni `llm-wiki/wiki/`, ni `.git/`. Elle ne fait aucune commande Git distante.
- **Demander au wiki** effectue une recherche locale classée ; ce n’est pas une génération d’IA.
- La désinstallation retire le programme et les raccourcis, mais conserve les projets, le registre, les snapshots et les journaux.

## Git

Versionnez ce dossier pour permettre le rollback. Les opérations d’ingestion du wiki doivent être commitées après leur exécution.
