# Plan d'implémentation – Frontend Galerie Talents

Ce document décrit le plan d'implémentation du projet frontend, du début à la fin, avec les détails et explications nécessaires pour comprendre les choix et l’organisation du code.

---

## 1. Vue d’ensemble du projet

### 1.1 Objectif

Construire une application web qui permet de :

- **S’authentifier** avec des comptes de test (muser1/muser2/muser3) et afficher des messages d’erreur précis.
- **Consulter une galerie d’images** fournie par l’API Unsplash, avec une interface responsive.
- **Liker des images** et conserver ces préférences par utilisateur, de façon persistante entre les sessions (stockage côté client).

### 1.2 Stack technique

- **Framework :** Next.js 14 (App Router).
- **Langage :** TypeScript.
- **Styles :** Tailwind CSS.
- **Stockage des likes :** IndexedDB via la librairie `idb` (équivalent côté navigateur de Level demandé dans le sujet).
- **API externe :** Unsplash (clé utilisée uniquement côté serveur pour ne pas l’exposer au client).

### 1.3 Contraintes respectées

- Next.js dernière version stable (14).
- Base de données côté client pour les likes (Level ou équivalent → idb/IndexedDB).
- Responsive (desktop et mobile).
- Code structuré, commenté, et respect des bonnes pratiques.

---

## 2. Structure des dossiers et rôles

Explication de l’organisation du code pour faciliter la maintenance et la lecture.

```
frontend/
├── src/
│   ├── app/                    # Routes et layout Next.js (App Router)
│   │   ├── layout.tsx          # Layout racine (html, body, métadonnées)
│   │   ├── page.tsx            # Page d'accueil → redirection vers /login
│   │   ├── globals.css         # Styles globaux + variables Tailwind
│   │   ├── login/
│   │   │   └── page.tsx        # Page de connexion
│   │   ├── gallery/
│   │   │   └── page.tsx        # Page galerie (protégée, après login)
│   │   └── api/
│   │       └── photos/
│   │           └── route.ts    # Route API Next.js : proxy vers Unsplash
│   ├── components/             # Composants React réutilisables
│   │   ├── auth/               # Tout ce qui concerne l'authentification
│   │   │   ├── LoginCard.tsx   # Carte contenant le formulaire de login
│   │   │   └── LoginForm.tsx   # Formulaire (champs, validation, erreurs)
│   │   └── gallery/
│   │       ├── ImageCard.tsx   # Une image + auteur + bouton like
│   │       └── ImageGrid.tsx   # Grille + infinite scroll (Intersection Observer)
│   ├── lib/                    # Logique métier et accès aux données
│   │   ├── auth.ts             # Règles de validation (muser1/2/3, messages d'erreur)
│   │   ├── unsplash.ts         # Appel à l'API Unsplash (côté serveur)
│   │   └── likes-db.ts         # Lecture/écriture des likes dans IndexedDB
│   ├── hooks/                  # Hooks React personnalisés
│   │   ├── useAuth.ts          # État utilisateur connecté + login/logout
│   │   ├── useLikes.ts         # Liste des likes + toggle, synchronisée avec IndexedDB
│   │   └── useUnsplashPhotos.ts# Chargement des photos + pagination / infinite scroll
│   └── types/                  # Types TypeScript partagés
│       ├── auth.ts             # AuthUser, AuthResult
│       └── gallery.ts          # UnsplashPhoto, réponses API
├── public/                     # Fichiers statiques (optionnel)
├── .env.example                # Exemple de variables d'environnement (sans clés)
├── .env.local                  # Clés réelles (jamais versionné, voir .gitignore)
├── README.md                   # Installation, configuration, usage
└── IMPLEMENTATION_PLAN.md      # Ce fichier
```

- **`app/`** : tout ce qui est “page” ou “route” (y compris l’API route `/api/photos`).
- **`components/`** : UI découpée en blocs réutilisables (auth vs galerie).
- **`lib/`** : logique pure (auth, Unsplash, IndexedDB) sans dépendance à React.
- **`hooks/`** : état et effets (auth, likes, chargement des photos) partagés entre composants.
- **`types/`** : contrat des données (auth, photos) pour TypeScript et pour la doc.

---

## 3. Plan par phase (détails et explications)

### Phase 0 : Préparation du projet

**Objectif :** avoir un projet Next.js prêt à développer (config, env, structure).

- **Création du projet**  
  - Next.js avec TypeScript, App Router, `src/`, Tailwind.  
  - Permet d’avoir tout de suite le routage, le build et les styles.

- **Variables d’environnement**  
  - `.env.example` : décrit les variables nécessaires (ex. `UNSPLASH_ACCESS_KEY`, `UNSPLASH_SECRET_KEY`) sans valeurs.  
  - `.env.local` : contient les vraies clés ; ce fichier est ignoré par Git (`.gitignore`) pour ne jamais committer de secrets.

- **Pourquoi la clé Unsplash côté serveur ?**  
  - L’API Unsplash est appelée depuis une **Route Handler** Next.js (`/api/photos`).  
  - Seul le serveur Node lit `process.env.UNSPLASH_ACCESS_KEY`.  
  - Le navigateur ne voit que l’URL `/api/photos?page=1`, pas la clé. Cela limite les abus et le vol de clé.

---

### Phase 1 : Authentification

**Objectif :** une page de login fidèle aux règles métier et une session utilisateur simple.

- **Règles métier (spécification)**  
  - `muser1` / `mpassword1` → succès.  
  - `muser2` / `mpassword2` → succès.  
  - `muser3` / `mpassword3` → erreur : *« Ce compte a été bloqué. »*  
  - Toute autre combinaison → erreur : *« Informations de connexion invalides »*  

  Ces règles sont implémentées dans **`lib/auth.ts`** dans une fonction `validateCredentials(username, password)` qui retourne `{ success, user?, errorMessage? }`. C’est de la logique pure, testable sans React.

- **Composants**  
  - **LoginForm** : champs identifiant / mot de passe, soumission, affichage du message d’erreur, désactivation du bouton pendant la soumission.  
  - **LoginCard** : mise en page (carte centrée, titre, sous-titre) et intégration du formulaire.

- **État “utilisateur connecté”**  
  - Le hook **`useAuth`** gère :  
    - la lecture au chargement depuis `sessionStorage` (clé `talents-gallery-user`) ;  
    - l’écriture en session après un login réussi ;  
    - la suppression en session au logout.  
  - On utilise **sessionStorage** (et non localStorage) pour que la session soit liée à l’onglet et expire à la fermeture.

- **Redirection après login**  
  - Si `validateCredentials` retourne `success`, on enregistre l’utilisateur en session et on appelle `router.push('/gallery')`.  
  - La page galerie lit l’utilisateur via `useAuth` ; s’il n’y en a pas, elle redirige vers `/login`.

- **Protection de la route galerie**  
  - Dans `app/gallery/page.tsx`, on vérifie `user` et `ready`.  
  - Si `ready && !user`, on fait `router.replace('/login')`.  
  - Tant que `!ready` ou pas d’utilisateur, on affiche un simple “Chargement…” pour éviter un flash vers la page login.

---

### Phase 2 : Galerie Unsplash

**Objectif :** afficher les photos Unsplash en grille responsive, avec chargement progressif (infinite scroll) et gestion des erreurs.

- **Route API `/api/photos`**  
  - Fichier : `app/api/photos/route.ts`.  
  - Méthode : `GET`.  
  - Paramètres de requête : `page`, `per_page` (optionnel).  
  - Le handler lit `process.env.UNSPLASH_ACCESS_KEY`, appelle `fetchUnsplashPhotos()` (définie dans `lib/unsplash.ts`), et renvoie `{ photos }` en JSON.  
  - En cas d’erreur (clé manquante, erreur Unsplash), on renvoie un code 500/502 et un message d’erreur.

- **Client Unsplash**  
  - `lib/unsplash.ts` contient une fonction `fetchUnsplashPhotos(accessKey, { page, perPage })` qui appelle `https://api.unsplash.com/photos`.  
  - Les types de réponses (liste de photos) sont définis dans `types/gallery.ts` (ex. `UnsplashPhoto` avec `id`, `urls`, `user`, etc.).

- **Hook `useUnsplashPhotos`**  
  - État : `photos`, `loading`, `loadingMore`, `error`, `hasMore`.  
  - Au montage : un `useEffect` charge la première page via `fetch('/api/photos?page=1&per_page=20')`.  
  - Une fonction `loadMore()` incrémente la page et refait un `fetch` en concaténant les résultats à `photos`.  
  - Un **ref** (`loadingMoreRef`) évite de lancer plusieurs fois `loadMore` en parallèle (race condition).  
  - Une fonction `retry()` remet la page à 1 et recharge (utile après une erreur réseau).

- **Composants galerie**  
  - **ImageCard** : affiche une image (via `next/image` pour optimisation), le nom de l’auteur, et un bouton like (cœur).  
  - **ImageGrid** : grille responsive (Tailwind : 1 colonne mobile, 2–4 selon la largeur).  
  - **Infinite scroll** : un élément “sentinel” en bas de la liste est observé avec **Intersection Observer**. Quand il devient visible, on appelle `onLoadMore()`. On évite les appels en double grâce au ref dans `useUnsplashPhotos`.

- **États de chargement et d’erreur**  
  - Pendant le premier chargement : grille de **skeletons** (blocs avec `animate-pulse`).  
  - Pendant le chargement des pages suivantes : texte “Chargement…” en bas.  
  - En cas d’erreur : message lisible + bouton “Réessayer” qui appelle `retry()`.

- **Responsive**  
  - Grille en `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4` pour s’adapter du mobile au desktop.  
  - Images avec `sizes` adapté pour que `next/image` charge la bonne taille.

---

### Phase 3 : Système de likes

**Objectif :** permettre de liker une image, afficher l’état “liké” visuellement, et persister les likes par utilisateur entre les sessions.

- **Pourquoi IndexedDB (idb) ?**  
  - Le sujet demande une “base de données côté client” type Level.  
  - Level tourne en Node ; dans le navigateur, l’équivalent naturel est **IndexedDB**.  
  - La librairie **`idb`** fournit une API Promises simple (openDB, get, put) et des types TypeScript.

- **Structure des données**  
  - Base : `talents-gallery-likes`.  
  - Store : `likes`.  
  - Une entrée par utilisateur : **clé** = `userId` (ex. `muser1`), **valeur** = tableau d’IDs de photos Unsplash (`string[]`).  
  - Ainsi, chaque utilisateur a sa propre liste de likes, sans conflit.

- **Fonctions dans `lib/likes-db.ts`**  
  - `getLikes(userId)` : retourne la liste des IDs likés pour cet utilisateur (ou `[]`).  
  - `toggleLike(userId, photoId)` : ajoute ou retire l’ID du tableau, puis sauvegarde avec `db.put()`.  
  - `isLiked(userId, photoId)` : retourne un booléen (optionnel, dérivable depuis `getLikes`).

- **Hook `useLikes(userId)`**  
  - Au montage, charge la liste des likes depuis IndexedDB avec `getLikes(userId)` et la met dans un state `likedIds` (Set pour des tests rapides).  
  - Expose `toggleLike(photoId)` : appelle `toggleLike` de la lib, puis met à jour le state local pour que l’UI se mette à jour immédiatement.  
  - Expose `isLiked(photoId)` (ou on peut dériver depuis `likedIds.has(photoId)`).

- **UI**  
  - Sous chaque image, un bouton “cœur” (icône SVG).  
  - Si l’image est likée : cœur plein, couleur rouge.  
  - Si non likée : cœur vide, gris, au survol rouge.  
  - Au clic : appel à `toggleLike(photo.id)` ; le state se met à jour et la liste reste cohérente avec IndexedDB.

- **Persistance**  
  - IndexedDB est persistante : elle survit au rechargement de la page et à la fermeture du navigateur.  
  - Lors de la prochaine visite, `useLikes` recharge `getLikes(userId)` au montage, donc les cœurs s’affichent correctement.

---

### Phase 4 : UX, responsive et finition

**Objectif :** une interface claire, accessible et sans bugs visibles.

- **Navigation**  
  - Page d’accueil (`/`) : redirection immédiate vers `/login` (via `redirect()` dans un Server Component).  
  - Après login : redirection vers `/gallery`.  
  - Depuis la galerie : lien “Déconnexion” qui appelle `logout()` du hook `useAuth` (efface la session et redirige vers `/login`).

- **En-tête galerie**  
  - Affiche le titre “Galerie”, le nom de l’utilisateur connecté et le bouton Déconnexion.  
  - Sticky pour rester visible au scroll.

- **Responsive**  
  - Déjà couvert par la grille et les breakpoints Tailwind.  
  - Boutons et zones cliquables suffisamment grandes sur mobile (touch targets).

- **Gestion des erreurs**  
  - Login : messages exacts selon la spécification (compte bloqué / identifiants invalides).  
  - Galerie : message d’erreur + bouton “Réessayer” si l’API photos échoue.  
  - API : si `UNSPLASH_ACCESS_KEY` est absente, la route renvoie une erreur 500 avec un message explicite.

---

## 4. Flux de données résumés

- **Login**  
  - Saisie → `LoginForm` → `useAuth.login()` → `validateCredentials()` (lib) → si succès : écriture session + `router.push('/gallery')`.

- **Galerie**  
  - `useAuth` : lit la session pour savoir qui est connecté.  
  - `useUnsplashPhotos` : charge les photos via `/api/photos` et gère la pagination.  
  - `useLikes(user?.username)` : charge les likes depuis IndexedDB, expose `toggleLike` et `likedIds`.  
  - `ImageGrid` reçoit `photos`, `likedIds`, `onToggleLike` et les transmet à chaque `ImageCard`.

- **Likes**  
  - Clic sur le cœur → `onToggleLike(photo.id)` → `useLikes.toggleLike()` → `likes-db.toggleLike(userId, photoId)` → mise à jour IndexedDB + state React → re-render avec le bon état du cœur.

---

## 5. Fichiers de configuration importants

- **`.gitignore`**  
  - Exclut `node_modules/`, `.next/`, `.env`, `.env.local`, logs, dossiers IDE, fichiers OS, etc.  
  - Permet de ne jamais committer de secrets ni de fichiers générés.

- **`.env.example`**  
  - Liste les variables attendues (ex. `UNSPLASH_ACCESS_KEY`, `UNSPLASH_SECRET_KEY`) sans valeurs.  
  - À copier en `.env.local` et à remplir avec les vraies clés.

- **`next.config.mjs`**  
  - Configure `images.remotePatterns` pour autoriser le domaine `images.unsplash.com`, afin que `next/image` puisse optimiser les images Unsplash.

---

## 6. Ordre recommandé pour lire ou modifier le code

1. **Types** : `types/auth.ts`, `types/gallery.ts`.  
2. **Logique métier** : `lib/auth.ts`, `lib/unsplash.ts`, `lib/likes-db.ts`.  
3. **API** : `app/api/photos/route.ts`.  
4. **Hooks** : `useAuth`, `useLikes`, `useUnsplashPhotos`.  
5. **Composants** : `LoginForm`, `LoginCard`, `ImageCard`, `ImageGrid`.  
6. **Pages** : `app/page.tsx`, `app/login/page.tsx`, `app/gallery/page.tsx`.

Ce plan couvre l’ensemble des décisions et des étapes d’implémentation du frontend, de la préparation du projet jusqu’à la galerie avec likes persistants et une UX soignée.
