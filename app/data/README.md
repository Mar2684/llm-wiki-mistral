# Données générées

`snapshot.js` est produit par `python app/build.py` à partir du Second Brain qui contient ce dossier `app/`.

`server.ini` est produit par `serve.py` : il contient le PID, le port, l’URL et la racine de l’instance pour permettre aux lanceurs Windows de rouvrir ou fermer le bon processus. Il est supprimé lors d’un arrêt propre. `server.log` conserve les messages lorsque Python fonctionne sans console.

Ces fichiers sont volontairement ignorés par Git : ils changent à chaque exécution et ne doivent pas devenir une source de vérité. Ne pas les éditer à la main. Le contrat et les règles de génération sont documentés dans `../cadrage/architecture.md`.
