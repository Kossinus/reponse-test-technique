# Plan d'implémentation – Backend Users API

Ce document décrit le plan d'implémentation du projet, phase par phase, avec les choix techniques et les explications pour faciliter la compréhension et la maintenance.

---

## Vue d'ensemble

L'API doit permettre de :
1. **Générer** des utilisateurs fictifs (JSON téléchargeable)
2. **Importer** ces utilisateurs en base (fichier JSON, dédoublonnage, mots de passe hashés)
3. **S'authentifier** (username ou email + mot de passe → JWT)
4. **Consulter son profil** (GET /me, JWT requis)
5. **Consulter un profil par username** (admin : tous, user : uniquement soi-même)

Stack retenue : **Node.js**, **TypeScript**, **Fastify**, **PostgreSQL**, **Prisma**, **Yarn**.

---

## Phase 0 : Initialisation du projet

### Objectif
Avoir un projet propre, typé et prêt à recevoir la logique métier.

### Actions réalisées

| Étape | Détail | Explication |
|-------|--------|-------------|
| **0.1** | `package.json` avec `"type": "module"` | Le projet utilise les **modules ESM** (import/export). Les extensions `.js` dans les imports TypeScript pointent vers les fichiers compilés. |
| **0.2** | `tsconfig.json` (strict, ES2022, NodeNext) | **Strict** évite les `any` implicites. **NodeNext** aligne la résolution des modules sur Node.js (fichiers .js en sortie). |
| **0.3** | Choix de **Fastify** | Framework HTTP performant, **typage natif**, **validation par schémas JSON Schema** (réutilisés pour Swagger), et écosystème moderne (plugins officiels). |
| **0.4** | Port **9090** | Variable d'environnement `PORT` avec fallback 9090, pour respecter la contrainte du cahier des charges. |
| **0.5** | Structure des dossiers | Séparation claire : `config/`, `controllers/`, `middlewares/`, `plugins/`, `routes/`, `schemas/`, `services/`, `types/`. Les **routes** délèguent aux **controllers**, qui s'appuient sur les **services** et la **config**. |

### Fichiers clés
- `src/config/env.ts` : centralise la lecture des variables d'environnement et lève une erreur si une variable obligatoire manque (`DATABASE_URL`, `JWT_SECRET`).
- `src/server.ts` : point d'entrée ; enregistrement des plugins (Prisma, multipart, Swagger) puis des routes.

---

## Phase 1 : Modèle de données et base (Prisma + PostgreSQL)

### Objectif
Définir le modèle **User** aligné sur le format JSON du cahier des charges et préparer la base PostgreSQL.

### Actions réalisées

| Étape | Détail | Explication |
|-------|--------|-------------|
| **1.1** | Modèle Prisma **User** | Champs : firstName, lastName, birthDate, city, country, avatar, company, jobPosition, mobile, username, email, **passwordHash** (jamais le mot de passe en clair), **role** (enum). |
| **1.2** | Contraintes **uniques** sur `email` et `username` | Permet de détecter les doublons à l'import et d'identifier un utilisateur à la connexion (username ou email). |
| **1.3** | Enum **Role** (admin, user) | Rôle utilisé pour l'autorisation sur GET /users/:username (admin : tous les profils, user : uniquement le sien). |
| **1.4** | Plugin **Prisma** (Fastify) | Un seul client Prisma partagé, connecté au démarrage et déconnecté à la fermeture du serveur. Accessible via `request.server.prisma`. |

### Fichiers clés
- `prisma/schema.prisma` : schéma de la base (tables, contraintes, enum).
- `src/plugins/prisma.ts` : enregistrement du client Prisma sur l'instance Fastify et hook `onClose` pour `$disconnect()`.

### Commandes utiles
- `yarn db:generate` : génère le client TypeScript Prisma.
- `yarn db:push` : applique le schéma à la base (sans historique de migrations).
- `yarn db:migrate` : crée et applique des migrations versionnées.

---

## Phase 2 : Génération d'utilisateurs (GET /api/users/generate)

### Objectif
Répondre à un GET avec un **tableau JSON** d'utilisateurs fictifs et déclencher le **téléchargement** du fichier dans le navigateur.

### Actions réalisées

| Étape | Détail | Explication |
|-------|--------|-------------|
| **2.1** | Service **userGenerator** avec `@faker-js/faker` | Génération de prénoms, noms, villes, pays (code ISO2), avatar, entreprise, poste, mobile, username, email, mot de passe aléatoire (6–10 caractères), rôle (admin ou user). Pas de valeurs "example" ou "test" grâce à Faker. |
| **2.2** | Unicité **email** et **username** dans un même lot | Pour un même appel, on évite les doublons dans le JSON généré (Sets pour vérifier). |
| **2.3** | Query **count** (défaut 10, max 100) | Limiter la charge et la taille de la réponse. |
| **2.4** | Headers de réponse | `Content-Type: application/json` et `Content-Disposition: attachment; filename="users.json"` pour que le navigateur propose le téléchargement. |

### Fichiers clés
- `src/services/userGenerator.ts` : fonction `generateUsers(count)` qui retourne un tableau d'objets au format attendu.
- `src/controllers/users.ts` : méthode `generate` qui lit `count`, appelle le service et renvoie le JSON avec les bons headers.

---

## Phase 3 : Import en lot (POST /api/users/batch)

### Objectif
Accepter un **fichier JSON** (multipart), valider le contenu, **dédoublonner** (email, username), **hasher les mots de passe** et renvoyer un **résumé** (total, importés, non importés).

### Actions réalisées

| Étape | Détail | Explication |
|-------|--------|-------------|
| **3.1** | Plugin **@fastify/multipart** | Gère le `Content-Type: multipart/form-data`. Le client doit envoyer le fichier dans un champ nommé **file**. |
| **3.2** | Limite de taille (ex. 10 Mo) | Évite les abus (grosse requête). |
| **3.3** | Parsing du JSON et normalisation | Si le JSON est invalide ou n'est pas un tableau, réponse 400. Chaque élément est normalisé (chaînes, date, rôle admin/user). |
| **3.4** | Dédoublonnage | Pour chaque enregistrement, vérification en base (email ou username déjà présents). Si oui, on ne l'importe pas et on compte dans "non importés". |
| **3.5** | Hash des mots de passe | **bcrypt** (via le service auth) avant `prisma.user.create`. On ne stocke jamais le mot de passe en clair. |
| **3.6** | Réponse **total / imported / notImported** | Résumé du traitement pour que le client sache combien ont été insérés et combien ignorés (doublons ou erreurs). |

### Fichiers clés
- `src/services/batchImport.ts` : fonction `importUsers(prisma, records)` qui boucle sur les enregistrements, vérifie les doublons, hash le mot de passe et crée les utilisateurs.
- `src/controllers/users.ts` : méthode `batchImport` qui récupère le fichier avec `request.file()`, parse le JSON, normalise et appelle le service, puis renvoie le résumé.

---

## Phase 4 : Authentification (POST /api/auth)

### Objectif
Accepter **username** (ou email) + **password**, vérifier en base, puis renvoyer un **JWT** contenant au moins l'**email** (et éventuellement l'id pour les requêtes suivantes).

### Actions réalisées

| Étape | Détail | Explication |
|-------|--------|-------------|
| **4.1** | Body **username** + **password** | Le champ `username` peut contenir soit le login soit l'email ; on fait une requête `OR` (username = X OR email = X). |
| **4.2** | Vérification du mot de passe | **bcrypt.compare** entre le mot de passe envoyé et le `passwordHash` stocké. |
| **4.3** | Génération du JWT | Payload typique : `{ email, sub: userId }`. Signé avec `JWT_SECRET`, expiration (ex. 24h) via `JWT_EXPIRES_IN`. |
| **4.4** | Réponse **{ accessToken }** | Un seul champ dans la réponse, comme demandé. |
| **4.5** | Gestion d'erreur | Identifiants invalides ou utilisateur introuvable → **401** avec message générique (pas de détail pour la sécurité). |

### Fichiers clés
- `src/services/auth.ts` : `hashPassword`, `verifyPassword`, `signToken`, `verifyToken`, `findUserByUsernameOrEmail`.
- `src/controllers/auth.ts` : lecture du body, recherche utilisateur, comparaison mot de passe, émission du JWT.
- `src/schemas/auth.ts` : schéma JSON pour le body (validation automatique par Fastify).

---

## Phase 5 : Routes protégées (middleware JWT, /me, /users/:username)

### Objectif
Protéger certaines routes avec un **JWT** et appliquer des **règles d'autorisation** (admin vs user) pour la consultation des profils.

### Actions réalisées

| Étape | Détail | Explication |
|-------|--------|-------------|
| **5.1** | Middleware **auth** | Lit l'en-tête `Authorization: Bearer <token>`, décode et vérifie le JWT (signature + expiration). Récupère l'utilisateur en base via l'email (ou l'id) du payload et l'attache à **request.user**. Si token absent ou invalide → **401**. |
| **5.2** | **GET /api/users/me** | Réservé aux requêtes authentifiées. Retourne le profil de `request.user` (sans le champ passwordHash). |
| **5.3** | **GET /api/users/:username** | Authentification requise. Si `request.user.role === 'admin'` → accès à n'importe quel profil. Si `request.user.role === 'user'` → accès uniquement si `request.user.username === params.username`, sinon **403**. Si l'utilisateur cible n'existe pas → **404**. |
| **5.4** | Séparation des routes publiques et protégées | Les routes **/generate** et **/batch** sont enregistrées sans hook. Les routes **/me** et **/:username** sont enregistrées dans un sous-contexte Fastify qui a un **preHandler** (auth). Ainsi, le middleware JWT ne s'applique qu'à ces deux routes. |
| **5.5** | Profil sans mot de passe | La fonction **toProfile** (ou équivalent) retourne uniquement les champs métier ; **passwordHash** n'est jamais exposé. |

### Fichiers clés
- `src/middlewares/auth.ts` : extraction du Bearer token, vérification JWT, chargement de l'utilisateur, attachement à `request.user`.
- `src/types/fastify.d.ts` : extension de `FastifyRequest` avec `user?: User` pour le typage.
- `src/routes/users.ts` : enregistrement des routes publiques puis du sous-contexte protégé avec le hook auth.

---

## Phase 6 : Documentation Swagger / OpenAPI

### Objectif
Exposer une **documentation interactive** de l'API (Swagger UI) et décrire les endpoints (paramètres, body, réponses, sécurité).

### Actions réalisées

| Étape | Détail | Explication |
|-------|--------|-------------|
| **6.1** | **@fastify/swagger** + **@fastify/swagger-ui** | Swagger génère l'OpenAPI à partir des **schémas** déjà définis sur les routes. Swagger UI sert l'interface sur une route dédiée. |
| **6.2** | Config OpenAPI 3.1 | Titre, description, serveur (ex. localhost:9090), **securitySchemes** : Bearer JWT pour les routes protégées. |
| **6.3** | Schémas sur les routes | Chaque route expose un `schema` (querystring, body, params, response). Cela sert à la fois à la **validation** Fastify et à la **doc** Swagger. Sur /me et /:username, **security: [{ bearerAuth: [] }]** indique que le JWT est requis. |
| **6.4** | Route **/api-docs** | Préfixe configuré pour Swagger UI ; l'utilisateur peut tester les endpoints directement depuis le navigateur. |

### Fichiers clés
- `src/config/swagger.ts` : options pour `@fastify/swagger` (openapi, info, servers, components.securitySchemes) et pour `@fastify/swagger-ui` (routePrefix: `/api-docs`).
- `src/server.ts` : enregistrement de swagger puis swagger-ui.
- Routes : propriété `schema` sur chaque endpoint (auth, users).

---

## Phase 7 : Gestion des erreurs et sécurité

### Objectif
Réponses d'erreur **cohérentes**, **validation des entrées** et bonnes pratiques de **sécurité** (secrets, taille des requêtes).

### Actions réalisées

| Étape | Détail | Explication |
|-------|--------|-------------|
| **7.1** | **setErrorHandler** global | Toute erreur non gérée est loguée et renvoyée avec un message générique en 500 (pas de stack en production). Les erreurs avec `statusCode` (ex. 400, 401) sont renvoyées avec le bon code. |
| **7.2** | Validation par **schémas** | Les body, query et params sont validés automatiquement par Fastify grâce aux schémas JSON Schema (auth, users). |
| **7.3** | Limite de taille (multipart) | Évite les requêtes trop volumineuses sur /batch. |
| **7.4** | Secrets en variables d'environnement | **JWT_SECRET** et **DATABASE_URL** ne sont jamais en dur ; lues depuis `process.env` (fichier `.env` via dotenv). Le fichier `.env` est dans le `.gitignore`. |

### Fichiers clés
- `src/server.ts` : `server.setErrorHandler(...)`.
- `src/config/env.ts` : lecture de `PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`.
- `.env.example` : modèle sans valeurs sensibles, à copier en `.env`.

---

## Phase 8 : Tests

### Objectif
Assurer la **stabilité** du comportement critique (génération, format, dédoublonnage) et donner une base pour des tests d'intégration ultérieurs.

### Actions réalisées

| Étape | Détail | Explication |
|-------|--------|-------------|
| **8.1** | **Jest** + **ts-jest** (ESM) | Exécution des tests TypeScript en mode ESM, aligné avec le projet. |
| **8.2** | Tests unitaires **userGenerator** | Vérification du nombre d'utilisateurs retournés, présence des champs obligatoires, rôle admin/user, longueur du mot de passe (6–10), unicité email/username dans un lot. |
| **8.3** | Couverture | Rapport de couverture dans `coverage/` (exclu du dépôt via `.gitignore`). |

### Fichiers clés
- `jest.config.js` : environnement Node, preset ts-jest ESM, pattern des fichiers de test.
- `src/services/__tests__/userGenerator.test.ts` : tests du service de génération.

### Évolutions possibles
- Tests d'intégration avec **supertest** (appel réel des routes).
- Base de test dédiée (SQLite ou PostgreSQL éphémère) pour tester l'import et l'auth.

---

## Phase 9 : Livrables et documentation

### Objectif
Permettre à un autre développeur (ou à toi plus tard) d'**installer**, **configurer** et **démarrer** le projet sans ambiguïté.

### Actions réalisées

| Étape | Détail | Explication |
|-------|--------|-------------|
| **9.1** | **README.md** | Prérequis (Node, Yarn, PostgreSQL), installation (`yarn install`), configuration (`.env`), commandes DB (`db:generate`, `db:push`), démarrage (`yarn dev`, `yarn start`), liste des endpoints, lien vers Swagger, structure du projet, commande des tests. |
| **9.2** | **Choix techniques** | Section dans le README (ou document à part) expliquant Fastify, Prisma, Faker, JWT, bcrypt, Swagger. |
| **9.3** | **.gitignore** efficace | Exclusion de `node_modules/`, `dist/`, `.env`, logs, coverage, IDE, fichiers temporaires, etc., pour ne versionner que le code et la config publique. |

### Fichiers clés
- `README.md` : mode d'emploi et choix techniques.
- `.gitignore` : liste détaillée ci-dessus.
- `PLAN_IMPLEMENTATION.md` : ce document.

---

## Ordre logique des développements

1. **Phase 0** → **Phase 1** : projet + modèle et base.
2. **Phase 4** + **Phase 5** : auth + JWT + routes protégées (/me, /:username), pour pouvoir tester l’accès sécurisé tôt.
3. **Phase 2** : génération (GET /generate).
4. **Phase 3** : import (POST /batch).
5. **Phase 6** : Swagger en s’appuyant sur les schémas déjà présents.
6. **Phase 7** : erreurs et sécurité en continu.
7. **Phase 8** : tests (unitaires puis intégration si besoin).
8. **Phase 9** : README et .gitignore.

---

## Résumé des fichiers par couche

| Couche | Rôle | Fichiers principaux |
|--------|------|----------------------|
| **Config** | Env, Swagger | `src/config/env.ts`, `src/config/swagger.ts` |
| **Modèle** | Base de données | `prisma/schema.prisma` |
| **Plugins** | Prisma, multipart | `src/plugins/prisma.ts` |
| **Services** | Logique métier | `userGenerator.ts`, `auth.ts`, `batchImport.ts` |
| **Controllers** | Orchestration, HTTP | `auth.ts`, `users.ts` |
| **Routes** | Déclaration des endpoints + schémas | `auth.ts`, `users.ts` |
| **Middlewares** | JWT | `auth.ts` |
| **Schemas** | Validation + doc | `auth.ts`, `users.ts` |
| **Types** | Typage Fastify | `types/fastify.d.ts` |

Ce plan peut servir de référence pour comprendre l’architecture et pour faire évoluer le projet (nouveaux endpoints, nouveaux rôles, etc.).
