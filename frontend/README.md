# Galerie Talents – Frontend

Application Next.js : authentification, galerie d'images (API Unsplash) et système de likes persistant côté client.

## Prérequis

- Node.js 18+
- Compte [Unsplash Developers](https://unsplash.com/developers) (clé d'accès)

## Installation

```bash
cd frontend
npm install
```

Si vous rencontrez une erreur de certificat SSL (`UNABLE_TO_GET_ISSUER_CERT_LOCALLY`) :

```bash
npm config set strict-ssl false
npm install
```

## Configuration

Copiez le fichier d'exemple et renseignez vos clés Unsplash :

```bash
cp .env.example .env.local
```

Éditez `.env.local` :

```
UNSPLASH_ACCESS_KEY=votre_access_key
UNSPLASH_SECRET_KEY=votre_secret_key
```

Le fichier `.env.local` n'est pas versionné (sécurité).

## Lancement

- Développement : `npm run dev` (ouvrir http://localhost:3000)
- Build : `npm run build`
- Production : `npm start`

## Comptes de test (authentification)

| Identifiant | Mot de passe | Résultat        |
|-------------|--------------|-----------------|
| muser1      | mpassword1   | Connexion OK    |
| muser2      | mpassword2   | Connexion OK    |
| muser3      | mpassword3   | Compte bloqué   |
| Autre       | -            | Identifiants invalides |

## Choix techniques

- **Next.js 14** (App Router) : pages serveur par défaut, Client Components pour formulaire de login et galerie.
- **Authentification** : logique côté client (spécification) ; session en `sessionStorage`.
- **Likes** : stockage côté client avec IndexedDB via la librairie `idb` (équivalent “navigateur” de Level).
- **Unsplash** : clé utilisée uniquement côté serveur (Route Handler `/api/photos`) pour ne pas l’exposer au client.
- **Infinite scroll** : Intersection Observer pour charger les pages suivantes.

## Structure

- `src/app` : routes (login, gallery, api/photos)
- `src/components` : auth (LoginForm, LoginCard), gallery (ImageCard, ImageGrid)
- `src/lib` : auth, unsplash, likes-db
- `src/hooks` : useAuth, useLikes, useUnsplashPhotos
