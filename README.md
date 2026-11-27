# TradeVault

TradeVault est une application front-end en français pour préparer une watchlist, consigner des trades et suivre quelques indicateurs personnels. Elle utilise HTML, CSS et JavaScript natif avec des ES modules : aucun framework, serveur applicatif ou service externe n'est requis.

> **Important :** TradeVault est un outil de suivi et de réflexion personnelle. Il ne passe aucun ordre et ne fournit pas de cotations réelles ni de conseils financiers. Le graphique de l'accueil est une simulation visuelle.

## Fonctionnalités

### Accueil

- Visualisation simulée avec chandeliers, tendance, ticks, niveaux de liquidité, volume et momentum.
- Navigation vers la Watchlist et le Journal.
- Les animations s'adaptent à la taille de l'écran, sont suspendues lorsque l'onglet n'est pas visible et respectent le réglage de réduction des animations du système.

### Watchlist

- Saisie libre d'un actif, d'un contexte de session, d'un biais, d'une zone, d'un risque, d'une règle et d'une priorité.
- Rappel émotionnel avant l'entrée : frustration, impatience, angoisse face au gain et culpabilité après retrait, entre autres états.
- Envoi d'un setup vers le Journal sous forme de brouillon prérempli. Le brouillon doit être vérifié puis enregistré dans le Journal.
- Suppression des éléments de la liste.

### Journal

- Enregistrement du nom du trade, de l'actif, du sens, du risque, du résultat, des émotions, du respect du plan et de notes.
- Recherche par actif et filtres combinables par émotion et respect du plan.
- KPIs recalculés sur les trades affichés : PNL total, nombre de trades et taux de respect du plan.
- Suppression d'un trade.

### Actions sur les pages de données

- **Charger des exemples** remplace les données actuelles par des exemples génériques (« Actif A », « Actif B », « Actif C »), après confirmation si des données existent.
- **Exporter** télécharge la Watchlist et le Journal au format JSON.
- **Effacer les données** supprime les collections enregistrées et tout brouillon en attente, après confirmation.

## Lancer l'application

Les ES modules doivent être servis via HTTP. Ouvrir directement `index.html` avec une adresse `file://` peut empêcher le navigateur de charger les modules correctement.

### Avec Visual Studio Code et Live Server

1. Ouvre le dossier du projet dans Visual Studio Code.
2. Installe l'extension **Live Server** si nécessaire.
3. Fais un clic droit sur `index.html`, puis choisis **Open with Live Server**.
4. Utilise la navigation de l'application pour accéder à la Watchlist et au Journal.

### Avec le serveur HTTP de Python

Depuis un terminal ouvert dans le dossier du projet, lance :

```powershell
py -m http.server 8000
```

Puis ouvre [http://localhost:8000](http://localhost:8000) dans ton navigateur. Pour arrêter le serveur, reviens au terminal et appuie sur `Ctrl+C`.

Le projet n'a pas d'étape de compilation ni de commande `npm install`.

## Données et stockage

Les données sont enregistrées dans le `localStorage` du navigateur, sans serveur ni compte utilisateur. Elles restent propres au navigateur et à l'origine utilisée : changer de navigateur, de profil, de domaine, de protocole ou de port peut afficher un stockage différent.

TradeVault utilise les clés suivantes :

| Clé | Contenu |
| --- | --- |
| `tradevault_watchlist_v1` | Éléments de la Watchlist |
| `tradevault_journal_nov2026_v1` | Trades du Journal |
| `tradevault_draft_trade_v1` | Brouillon temporaire transmis au Journal |

Utilise **Exporter** pour conserver une copie JSON avant d'effacer les données du navigateur. Les exemples remplacent les données existantes ; l'application demande confirmation avant cette action.

## Structure du projet

```text
TradeVault/
├── index.html              # Accueil et animations simulées
├── watchlist.html          # Préparation et suivi de la Watchlist
├── journal.html            # Saisie, filtres et historique des trades
├── styles.css              # Styles partagés et responsive
└── js/
    ├── app.js              # Point d'entrée et routage léger par page
    ├── dataApp.js          # Stockage et actions partagées des pages de données
    ├── storage.js          # Accès au localStorage et clés centralisées
    ├── formatters.js       # Échappement HTML et fonctions de formatage
    ├── components.js       # Badges, cartes KPI et bannières réutilisables
    ├── homeAnimations.js   # Simulation canvas et animations de l'accueil
    ├── watchlist.js        # Formulaire, filtre émotionnel et liste
    └── journal.js          # Formulaire, filtres, KPIs et historique
```

Chaque page charge `js/app.js` comme module. Celui-ci initialise uniquement les modules nécessaires à la page active. Les données de la Watchlist et du Journal sont partagées entre les pages via le stockage local du même navigateur et de la même origine.

## Compatibilité

Utilise une version récente de Chrome, Edge ou Firefox prenant en charge les ES modules, `localStorage` et le canvas 2D. Si une page ne semble pas refléter les derniers changements, recharge-la sans utiliser le cache (`Ctrl+F5`) et vérifie que le serveur local est toujours actif.