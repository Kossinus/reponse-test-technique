# Backend Users API

API REST de génération, import et gestion d'utilisateurs avec authentification JWT (Node.js, TypeScript, Fastify, PostgreSQL, Prisma).

## Choix techniques

- **Runtime** : Node.js 18+
- **Langage** : TypeScript (strict)
- **Framework** : **Fastify** (performances, typage, validation par schémas JSON Schema, écosystème moderne)
- **Base de données** : **PostgreSQL** avec **Prisma** (ORM typé, migrations)
- **Génération de données** : `@faker-js/faker`
- **Auth** : JWT (`jsonwebtoken`), mots de passe hashés avec **bcrypt**
- **Documentation** : OpenAPI 3.1 + Swagger UI (`@fastify/swagger`, `@fastify/swagger-ui`)
- **Gestionnaire de paquets** : Yarn

## Prérequis

- Node.js 18+
- Yarn
- PostgreSQL (local ou distant)

## Installation

```bash
cd backend
yarn install
```

## Configuration

Copier `.env.example` vers `.env` et renseigner :

- `PORT` : port du serveur (défaut : 9090)
- `DATABASE_URL` : URL de connexion PostgreSQL (ex. `postgresql://user:password@localhost:5432/backend_users?schema=public`)
- `JWT_SECRET` : clé secrète pour signer les JWT

## Base de données

```bash
# Générer le client Prisma
yarn db:generate

# Créer les tables (schéma appliqué sans migration)
yarn db:push

# Ou utiliser les migrations
yarn db:migrate
```

## Démarrage

```bash
# Développement (watch)
yarn dev

# Production
yarn build
yarn start
```

L'API écoute sur **http://localhost:9090** (ou le port défini dans `PORT`).

## Endpoints

| Méthode | Route | Auth | Description |
|--------|--------|------|-------------|
| GET | `/api/users/generate?count=10` | Non | Génère un JSON d'utilisateurs fictifs (téléchargement) |
| POST | `/api/users/batch` | Non | Import en base (multipart, champ `file`) |
| POST | `/api/auth` | Non | Connexion (username ou email + password) → JWT |
| GET | `/api/users/me` | JWT | Profil de l'utilisateur connecté |
| GET | `/api/users/:username` | JWT | Profil par username (admin: tous, user: soi uniquement) |

- **Documentation interactive** : http://localhost:9090/api-docs (Swagger UI)
- **Health** : GET `/health`

## Tests

```bash
yarn test
```

## Structure du projet

```
backend/
├── prisma/
│   └── schema.prisma
├── src/
│   ├── config/       # env, swagger
│   ├── controllers/
│   ├── middlewares/  # auth JWT
│   ├── plugins/      # Prisma
│   ├── routes/
│   ├── schemas/      # JSON Schema (validation + doc)
│   ├── services/
│   ├── types/
│   └── server.ts
├── .env.example
├── package.json
└── tsconfig.json
```

## Note

En cas d'erreur `unable to get local issuer certificate` lors de `yarn install`, configurer le proxy/certificat de ton environnement ou exécuter depuis un réseau sans proxy strict.
