# Rapport de validation des maquettes

**Date :** 2026-12-28  
**Périmètre :** `app/`, application et dossier de cadrage inclus.

## Contrôles effectués

### Syntaxe JavaScript

Commande depuis la racine du projet :

```bash
node --check app/assets/app.js
```

Résultat : **OK**.

### Structure HTML et références locales

Les quatre fichiers HTML de l’app et la planche de preuves ont été analysés avec le parseur Python `HTMLParser`. Les références `href` et `src` locales ont été résolues et leur existence vérifiée.

Résultat :

```text
app/index.html: OK
app/provenance.html: OK
app/sante.html: OK
app/chronologie.html: OK
app/cadrage/proofs/maquettes.html: OK
```

### Contrôle HTTP

L’application a été servie temporairement avec `python -m http.server`, puis interrogée avec `curl`.

Résultat :

```text
200 app/cadrage/proofs/maquettes.html
200 app/index.html
200 app/provenance.html
200 app/sante.html
200 app/chronologie.html
200 app/assets/styles.css
200 app/assets/app.js
```

Le serveur temporaire a été arrêté après la vérification.

### Contrôle du design system

La feuille CSS a été relue après la refonte éditoriale. Les anciennes couleurs violettes et les dégradés ont été retirés des styles actifs. Les accolades CSS et la syntaxe JavaScript ont été revérifiées.

Résultat : **OK**.

## Preuve visuelle

[Ouvrir la planche de preuves visuelles](maquettes.html) intègre les quatre vraies pages de l’app dans des iframes et propose un lien direct vers chacune.

Les captures d’écran ne sont pas incluses, car aucun outil de capture n’est disponible dans cette session. La planche HTML est donc la preuve visuelle livrée, sans simulation de capture.

## Intégrité des fichiers

Le fichier [manifest.sha256](manifest.sha256) contient les empreintes SHA-256 des fichiers livrés, hors manifeste lui-même.

Vérification depuis la racine du projet :

```bash
sha256sum -c app/cadrage/proofs/manifest.sha256
```
