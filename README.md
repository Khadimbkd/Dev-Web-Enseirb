# SeenFlix — le carnet du cinéphile

Application web de recherche de films et de séries, avec une liste personnelle de favoris notés et annotés.
Projet du module de développement web (R&I, 2A, ENSEIRB-MATMECA) ; le sujet complet est dans [`ProjetWeb.md`](ProjetWeb.md).

Équipe : Khadim DIENG, Martin MOTZ, Julien POULTIER.

![Page d’accueil](docs/screenshots/accueil.png)

## Sommaire

- [Aperçu](#aperçu)
- [Fonctionnalités](#fonctionnalités)
- [Architecture](#architecture)
- [Installation (moins de 5 minutes)](#installation-moins-de-5-minutes)
- [API REST](#api-rest)
- [Base de données](#base-de-données)
- [Tests](#tests)
- [Structure du dépôt](#structure-du-dépôt)

## Aperçu

L’interface reprend l’esthétique d’un programme de ciné-club imprimé : papier ivoire, encre noire, tampons vermillon, favoris présentés comme des billets de cinéma perforés.

| Recherche | Fiche d’une œuvre |
|---|---|
| ![Recherche « matrix »](docs/screenshots/recherche.png) | ![Fiche de Matrix](docs/screenshots/fiche.png) |

| Mon carnet (favoris) | Connexion |
|---|---|
| ![Liste des favoris](docs/screenshots/carnet.png) | ![Page de connexion](docs/screenshots/connexion.png) |

| Thème sombre automatique | Mobile |
|---|---|
| ![Favoris en thème sombre](docs/screenshots/carnet-sombre.png) | <img src="docs/screenshots/mobile.png" alt="Fiche de Breaking Bad sur mobile" width="260"> |

## Fonctionnalités

**Visiteur**
- Rechercher un film ou une série par mot-clé (données TMDB) ; la recherche reste dans l’URL.
- Consulter la fiche d’une œuvre : affiche, synopsis, genres, durée ou nombre de saisons, réalisation, distribution, note TMDB.
- Créer un compte et se connecter.

**Utilisateur connecté**
- Ajouter une œuvre à ses favoris depuis la recherche ou la fiche, et l’en retirer (avec possibilité d’annuler).
- Donner une note sur 5 et un commentaire à chaque favori, et les modifier.
- Filtrer ses favoris (films / séries) et les trier (date d’ajout, note, titre).
- Rester connecté : l’access token est renouvelé automatiquement grâce au refresh token.

**Qualité**
- Validation de toutes les entrées côté serveur (Zod) et côté client.
- Erreurs JSON homogènes `{ error: { message, code } }`, traduites en messages clairs dans l’interface.
- Accessibilité : navigation au clavier, lien d’évitement, notation utilisable au clavier, animations désactivées si l’utilisateur le demande.
- Responsive (dès 360 px) et thème sombre selon le réglage du système.

## Architecture

```mermaid
flowchart LR
    U[Navigateur] -->|SPA Vue 3| F[Frontend<br/>Vite · Pinia · Vue Router · Axios]
    F -->|REST + JWT| B[Backend<br/>Node.js · Express]
    B -->|pg, requêtes paramétrées| D[(PostgreSQL)]
    B -->|HTTP + cache LRU 10 min| T[API TMDB]
```

| Couche | Choix | Pourquoi |
|---|---|---|
| Frontend | Vue 3, Vue Router, **Pinia**, **Axios** | Pinia pour l’état global (session, favoris, cache des fiches) ; un client Axios unique ajoute le jeton et gère son renouvellement |
| Backend | Express 5, Zod, bcrypt, jsonwebtoken, lru-cache, morgan | API REST découpée en routes, middlewares, services et modèles |
| Base | **PostgreSQL** avec le module `pg` (pas d’ORM) | Base SQL relationnelle, contraintes d’unicité gérées par la base |
| API externe | TMDB, appelée uniquement par le backend | La clé API reste secrète ; les réponses sont mises en cache |

**Authentification.** Les mots de passe sont hachés avec bcrypt. `/auth/login` renvoie un *access token* JWT (15 min) et un *refresh token* (7 jours) enregistré en base. `/auth/refresh` applique une **rotation** : l’ancien refresh token est supprimé, il ne peut servir qu’une fois. Côté client, une requête qui reçoit un 401 déclenche un seul renouvellement partagé, puis est rejouée.

**Cache TMDB.** Les recherches (clé : `search:<mot-clé en minuscules>`) et les fiches (clé : `details:<type>:<id>`) sont gardées 10 minutes dans un cache LRU. Chaque accès est journalisé :

```
Cache MISS "matrix"
GET /movies/search?q=matrix 200 209.655 ms - 8376
Cache HIT "matrix"
GET /movies/search?q=matrix 200 0.724 ms - 8376
```

## Installation (moins de 5 minutes)

### Prérequis

- Node.js 22.18+ (ou 24.12+)
- PostgreSQL 14 ou plus récent
- Une clé d’API TMDB (v3), gratuite : compte sur [themoviedb.org](https://www.themoviedb.org), puis *Paramètres → API*

### 1. Base de données

Créer un utilisateur et une base `seenflix`, par exemple sous Linux :

```bash
sudo -u postgres psql -c "CREATE ROLE seenflix LOGIN PASSWORD 'motdepasse';"
sudo -u postgres psql -c "CREATE DATABASE seenflix OWNER seenflix;"
```

Sous macOS (Homebrew) : `brew install postgresql@14 && brew services start postgresql@14 && createdb seenflix`.

### 2. Backend

```bash
cd backend
cp .env.example .env     # puis remplir les valeurs (voir ci-dessous)
npm ci
npm run db:reset         # crée les tables et le compte de démo
npm run dev              # http://localhost:3000
```

| Variable (`backend/.env`) | Rôle |
|---|---|
| `PORT` | port de l’API (3000 par défaut) |
| `FRONTEND_URL` | origine autorisée par CORS (`http://localhost:5173`) |
| `DATABASE_URL` | ex. `postgres://seenflix:motdepasse@localhost:5432/seenflix` |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | deux secrets longs et différents, ex. `openssl rand -hex 32` |
| `TMDB_API_KEY` | clé d’API TMDB v3 |

La documentation interactive de l’API est servie sur **http://localhost:3000/docs** (Swagger UI, depuis `backend/openapi.yaml`).

### 3. Frontend

```bash
cd frontend
npm ci
npm run dev              # http://localhost:5173
```

Si le backend n’est pas sur `http://localhost:3000`, copier `frontend/.env.example` en `.env.local` et adapter `VITE_API_URL`.

### Compte de démo

`alice@example.org` / `Passw0rd!` — avec 3 favoris : Matrix, Inception, Breaking Bad.

### Scripts

| Commande | Rôle |
|---|---|
| `backend` : `npm run dev` | API avec rechargement automatique |
| `backend` : `npm start` | API sans rechargement |
| `backend` : `npm run db:reset` | **supprime** les tables, les recrée (`schema.sql`) et relance le seed ; refusé si `NODE_ENV=production` |
| `backend` : `npm run db:seed` | insère le compte de démo et ses favoris (relançable sans doublon) |
| `backend` : `npm test` / `npm run test:coverage` | tests unitaires / rapport de couverture |
| `frontend` : `npm run dev` / `npm run build` | serveur de développement / build de production |
| `frontend` : `npm run test:unit -- --run` | tests unitaires |

## API REST

Toutes les réponses sont en JSON ; les erreurs suivent le format `{ "error": { "message": "...", "code": "..." } }`.

| Méthode | Route | Accès | Rôle | Statuts |
|---|---|---|---|---|
| GET | `/health` | public | état de l’API | 200 |
| POST | `/auth/register` | public | inscription `{ email, password }` | 201, 400, 409 |
| POST | `/auth/login` | public | connexion → `{ accessToken, refreshToken }` | 200, 400, 401 |
| POST | `/auth/refresh` | public | `{ refreshToken }` → nouveaux jetons (rotation) | 200, 400, 401 |
| GET | `/me/favorites` | connecté | liste des favoris | 200, 401 |
| POST | `/me/favorites` | connecté | ajout `{ tmdbId, type, rating?, comment? }` | 201, 400, 401, 409 |
| PATCH | `/me/favorites/:id` | connecté | modifier `rating` et/ou `comment` | 200, 400, 401, 404 |
| DELETE | `/me/favorites/:id` | connecté | suppression | 204, 400, 401, 404 |
| GET | `/movies/search?q=` | public | recherche TMDB (films et séries) | 200, 400, 500 |
| GET | `/movies/:type/:id` | public | fiche détaillée (`movie` ou `tv`) | 200, 400, 404, 500 |

Le détail (schémas, exemples) est dans [`backend/openapi.yaml`](backend/openapi.yaml).

## Base de données

| Table | Contenu |
|---|---|
| `users` | `id`, `email` (unique), `password_hash` (bcrypt), `created_at` |
| `refresh_tokens` | `id` (UUID), `user_id`, `expires_at` : refresh tokens encore valides |
| `media` | film ou série TMDB : `id`, `tmdb_id`, `type` (`movie` / `tv`), unique sur (`tmdb_id`, `type`) |
| `favorites` | `id`, `user_id`, `media_id`, `rating` (1 à 5, optionnel), `comment` (optionnel), `created_at`, unique sur (`user_id`, `media_id`) |

Le MCD et le modèle relationnel sont dans [`modele-donnees.drawio`](modele-donnees.drawio) ; le schéma SQL est dans [`backend/src/db/schema.sql`](backend/src/db/schema.sql).

Toutes les requêtes sont paramétrées. Les modèles (`backend/src/models/`) laissent remonter les erreurs de la base ; les routes les convertissent en erreurs HTTP (par exemple un doublon, code PostgreSQL `23505`, devient un 409).

Pour explorer la base :

```bash
cd backend
set -a; source .env; set +a
psql "$DATABASE_URL"     # puis \dt, \d favorites, SELECT * FROM users; …
```

## Tests

| Partie | Outil | Résultat |
|---|---|---|
| Backend | Vitest + Supertest (base et TMDB simulées) | 58 tests, **96 %** des lignes couvertes |
| Frontend | Vitest + Vue Test Utils (jsdom) | 214 tests, **97,8 %** des instructions couvertes |

Côté backend, les tests couvrent l’inscription, la connexion et la rotation des refresh tokens, les routes de favoris (validation, 401, 404, 409), la recherche et le cache. Côté frontend : la session, le renouvellement automatique du jeton, les stores (favoris, fiches), les gardes du routeur, les composants, les six vues (formulaires, recherche, favoris avec filtres et annulation du retrait, fiche), la notation au clavier et le nettoyage des redirections.

```bash
cd backend && npm run test:coverage
cd frontend && npm run test:coverage
```

Les tests et la couverture sont exécutés à chaque pull request par GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) ; le build du frontend y est vérifié aussi.

## Structure du dépôt

```
.
├── backend/
│   ├── openapi.yaml          documentation de l’API (servie sur /docs)
│   ├── src/
│   │   ├── routes/           auth, me (favoris), movies, health
│   │   ├── services/         jetons JWT, client TMDB + cache
│   │   ├── models/           accès SQL : users, favorites, refreshTokens
│   │   ├── middlewares/      authentification, gestion des erreurs
│   │   ├── db/               pool, schema.sql, seed, reset
│   │   └── utils/
│   └── tests/
├── frontend/                 voir frontend/README.md
│   └── src/  api · stores · router · views · components · lib · __tests__
├── docs/screenshots/         captures d’écran de ce README
├── modele-donnees.drawio     MCD et modèle relationnel
└── ProjetWeb.md              sujet du projet
```

---

Ce produit utilise l’API TMDB mais n’est ni approuvé ni certifié par TMDB. Données et images : [themoviedb.org](https://www.themoviedb.org).
