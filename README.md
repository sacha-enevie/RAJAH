# Rajah 🐾

**Le compagnon santé, nutrition et bien-être de Laurence et Elena.**
Rajah est une application web installable sur iPhone (PWA), entièrement en français, pensée pour donner envie de revenir chaque jour : un chat compagnon, un jardin qui fleurit grâce aux bonnes habitudes, et un suivi bienveillant, sans culpabilité ni restriction.

> Rajah ne pose jamais de diagnostic et ne remplace pas un professionnel de santé.

---

## Ce que fait l'application

| Espace | Fonctions |
| --- | --- |
| **Profils** | Deux espaces indépendants (Laurence, Elena), chacun protégé par un code à 4 chiffres. Données chiffrées sur l'appareil (AES-GCM 256, clé dérivée du code par PBKDF2 310 000 itérations). Verrouillage automatique. |
| **Questionnaire d'accueil** | 12 étapes ludiques avec Rajah : âge, taille, poids facultatif, objectifs, habitudes, plats préférés, aliments détestés, allergies, intolérances, santé, sommeil, activité, motivation, robe du chat. |
| **Aujourd'hui** | Message personnalisé, anneaux protéines/fibres/glucides, calories (optionnelles), lipides, sucres, vitamines et minéraux, hydratation (verres à remplir), météo intérieure (humeur, énergie, sommeil, mouvement, poids facultatif), défi du jour, conseil du jour, anecdote, quiz, aliments pour compléter la journée, niveau et défis de la semaine, encouragements reçus. |
| **Journal** | Repas par moment de la journée, navigation par jour, modification des quantités, favoris, ressenti après chaque repas. Ajout par **recherche** (table CIQUAL intégrée + Open Food Facts), **scan de code-barres**, **description texte ou vocale**, **photo de l'assiette** (IA). Chaque valeur est marquée **réelle**, **estimée** ou **indisponible**. |
| **Jardin** | Jardin personnel animé (plantes liées à chaque habitude, arbre qui grandit avec le niveau, papillons, abeilles), jardin commun mère-fille, défis duo, encouragements, défis du jour et de la semaine, 18 badges, calendrier de progression, joker bienveillant pour les séries. |
| **Coach Rajah** | Discussion avec le coach (IA Claude, ou coach hors-ligne), analyse des habitudes, menus équilibrés de la semaine adaptés aux goûts/allergies/régime, liste de courses automatique par rayon, recettes selon le contenu du frigo. |
| **Santé** | Ressentis du jour (douleurs, ballonnements, fatigue, nausées, confort digestif, transit Bristol, bouffées de chaleur), suivi du cycle avec prévisions, ménopause, **mode récupération** (consignes des médecins, aucun objectif calorique, recettes douces, signaux d'alerte), courbes et tendances, **rapport pour les médecins** (HTML imprimable) et export CSV. |
| **Mon espace** | Courbes 7 j / 30 j / 3 mois / 1 an (poids, eau, sommeil, humeur, énergie, fibres, protéines, calories, mouvement), bilan hebdomadaire, objectifs, profil alimentaire, rappels (+ export Calendrier .ics), réglages de partage, sécurité, sauvegarde, synchronisation. |

### Garde-fous santé

- Aucune restriction calorique automatique en mode récupération ; les calories y sont masquées par défaut.
- La perte de poids reste « progressive » : déficit doux (300 kcal), plancher à 1 600 kcal, désactivée en récupération.
- Les points d'expérience récompensent uniquement des habitudes positives (eau, repas notés, météo, défis, quiz, écoute de soi), jamais le fait de manger moins ou de perdre du poids.
- Le coach IA reçoit des consignes strictes : pas de diagnostic, pas de régime, renvoi vers un médecin ou le 15 en cas de signe inquiétant, respect des consignes médicales.

---

## Fonctions qui nécessitent une connexion externe

| Fonction | Service | Clé ? | Sans connexion |
| --- | --- | --- | --- |
| Recherche d'aliments courants | Table CIQUAL (ANSES), intégrée | Non | ✅ fonctionne |
| Produits du commerce, code-barres | [Open Food Facts](https://world.openfoodfacts.org) | Non (internet) | recherche CIQUAL seulement |
| Scan de code-barres | Caméra de l'iPhone | Autorisation caméra | saisie manuelle du code |
| Dictée vocale | Reconnaissance vocale du navigateur / micro du clavier iOS | Non | clavier |
| **Coach IA, photo d'assiette, analyse fine, bilans IA, idées frigo** | **Claude (Anthropic)** | **`ANTHROPIC_API_KEY` sur le serveur Rajah** | coach hors-ligne (règles + recettes) |
| Synchronisation entre les deux iPhone | Serveur Rajah (`server/`) | Code d'invitation | chaque iPhone garde ses données |

La clé API n'est **jamais** dans l'application : elle reste sur le serveur. Dans l'aperçu publié sur claude.ai, l'IA fonctionne sans clé (elle utilise le compte Claude de la personne qui regarde).

---

## Démarrer

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # PWA dans dist/ (à héberger en https)
npm run build:artifact  # un seul fichier HTML autonome (aperçu)
```

### Mettre en ligne sur GitHub Pages (gratuit)

1. Crée un dépôt `rajah` sur GitHub et pousse ce dossier.
2. Dans le dépôt : *Settings → Pages → Source : GitHub Actions*. Le workflow `.github/workflows/pages.yml` publie automatiquement `dist/` à chaque push sur `main`.
3. L'app sera disponible sur `https://<ton-compte>.github.io/rajah/`.

### Installer sur iPhone

Ouvrir l'adresse dans **Safari** → bouton **Partager** → **Sur l'écran d'accueil**. Rajah s'ouvre alors en plein écran, fonctionne hors-ligne et garde les données après fermeture.

### Serveur familial (facultatif : IA + synchronisation)

```bash
cd server && npm install
RAJAH_INVITE="un-code-secret" \
ANTHROPIC_API_KEY="sk-ant-..." \
RAJAH_ORIGIN="https://<ton-compte>.github.io" \
npm start            # http://localhost:8787
```

Hébergeable sur n'importe quel service Node (Render, Railway, Fly.io, un Raspberry Pi…), derrière HTTPS. Ensuite, dans l'app : *Mon espace → À propos → Serveur Rajah* (adresse), puis *Synchroniser mes appareils* (nom de famille, code d'invitation, mot de passe de 10 caractères minimum). Variables : `PORT`, `RAJAH_INVITE`, `RAJAH_ORIGIN`, `RAJAH_DATA`, `ANTHROPIC_API_KEY`, `CLAUDE_MODEL` (défaut `claude-opus-5-5`).

Le serveur ne voit que : des coffres chiffrés de bout en bout (clé dérivée du mot de passe côté téléphone), et l'instantané que chacune a choisi de partager (niveau, jardin, série, défis… jamais les symptômes par défaut).

### Importer la table CIQUAL complète

La table intégrée contient ~120 aliments courants (valeurs arrondies d'après CIQUAL). Pour les ~3 200 aliments : télécharge la table sur [ciqual.anses.fr](https://ciqual.anses.fr), exporte-la en CSV (séparateur `;`), puis :

```bash
node scripts/import-ciqual.mjs Table_Ciqual.csv > src/data/ciqual-full.json
```

---

## Architecture

- **React 19 + TypeScript + Vite**, PWA (`vite-plugin-pwa`, service worker hors-ligne).
- **État** : Zustand. **Stockage** : IndexedDB (`idb-keyval`), un coffre chiffré par profil + un espace partagé limité.
- **Code-barres** : `@zxing/browser`. **Animations** : CSS + `canvas-confetti`.
- `src/lib` : chiffrement, nutrition, jeu, coach hors-ligne, IA, Open Food Facts, export, synchronisation.
- `src/data` : aliments, recettes, conseils, anecdotes, quiz, défis, badges.
- `src/screens` : écrans. `server/` : serveur Node sans framework.
