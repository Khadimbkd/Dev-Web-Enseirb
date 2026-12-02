# SeenFlix — frontend

Interface Vue 3 de SeenFlix, « le carnet du cinéphile » : recherche de films et de séries (TMDB via le backend), fiches détaillées, carnet de favoris avec note sur 5 et annotation.

## Prérequis

- Node.js `^22.18` ou `>=24.12`
- Le backend SeenFlix lancé (par défaut sur `http://localhost:3000`, voir le [README principal](../README.md))

## Installation et lancement

```sh
npm install
cp .env.example .env.local   # facultatif : à adapter si le backend n’est pas sur le port 3000
npm run dev                  # http://localhost:5173
```

Compte de démonstration : `alice@example.org` / `Passw0rd!`.

## Variables d’environnement

| Variable       | Rôle                   | Valeur par défaut       |
| -------------- | ---------------------- | ----------------------- |
| `VITE_API_URL` | URL de base du backend | `http://localhost:3000` |

Le backend n’autorise par défaut que l’origine `http://localhost:5173` (CORS).

## Scripts

| Commande            | Effet                                          |
| ------------------- | ---------------------------------------------- |
| `npm run dev`       | serveur de développement Vite                  |
| `npm run build`     | build de production dans `dist/`               |
| `npm run preview`   | sert le build de production                    |
| `npm run test:unit` | tests unitaires Vitest (`-- --run` sans watch) |
| `npm run format`    | formatage Prettier de `src/`                   |

## Structure

```
src/
├── api/          client axios (jeton Bearer, renouvellement automatique) et appels REST
├── stores/       Pinia : auth (session persistée), favorites, media (cache des fiches)
├── router/       routes, garde d’authentification, titres de page
├── views/        Accueil, Connexion/Inscription, Recherche, Fiche, Mon carnet, 404
├── components/   en-tête, pied de page, billets, planche contact, notation…
├── composables/  useDocumentTitle
├── lib/          fonctions pures : format, erreurs, redirection, tri/filtre, validation
├── assets/       main.css (variables de design, styles de base)
└── __tests__/    tests unitaires
```

## Routes

| Chemin                       | Page                                            |
| ---------------------------- | ----------------------------------------------- |
| `/`                          | accueil                                         |
| `/connexion`, `/inscription` | authentification (`/login` redirige)            |
| `/recherche?q=…`             | recherche (la requête reste dans l’URL)         |
| `/oeuvre/:type/:id`          | fiche d’un film (`movie`) ou d’une série (`tv`) |
| `/favoris`                   | carnet de favoris (protégé)                     |

## Session

Les jetons (`accessToken`, `refreshToken`) et l’e-mail sont stockés dans le `localStorage`. Quand une requête reçoit une 401, le client appelle une seule fois `POST /auth/refresh` (appel partagé entre les requêtes simultanées), enregistre les nouveaux jetons puis rejoue la requête. Si le renouvellement échoue, la session est vidée et l’utilisateur est renvoyé vers `/connexion?redirect=…`.

## Design

Direction « programme de ciné-club » : papier ivoire et encre, une seule couleur d’accent vermillon, typographies Fraunces (titres), Archivo Narrow (interface) et IBM Plex Mono (métadonnées), auto-hébergées via `@fontsource`. Un thème sombre « salle obscure » suit `prefers-color-scheme`, et les animations sont désactivées avec `prefers-reduced-motion`.

Ce produit utilise l’API TMDB mais n’est ni approuvé ni certifié par TMDB.
