# 🔐 Password Manager — DevSecOps

Coffre-fort de mots de passe sécurisé. Projet final du module DevSecOps.

## Architecture

```
[Browser] ──HTTPS──> [Nginx (frontend container)] ──HTTP──> [Express API] ──> [MariaDB]
                          serves React SPA
                          + reverse-proxy /api/*
```

3 conteneurs Docker, isolés sur un réseau bridge privé. La base n'est pas exposée à l'hôte.

## Stack

| Couche | Tech |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Axios, React Router |
| Backend | Node 20, Express 4, mysql2, bcryptjs, jsonwebtoken, helmet, express-validator, express-rate-limit |
| DB | MariaDB 10.11 (InnoDB, utf8mb4) |
| Reverse proxy | Nginx 1.25-alpine |
| Crypto | Node `crypto` natif — AES-256-GCM avec IV unique |

## Sécurité

- **Chiffrement applicatif** des mots de passe : AES-256-GCM, IV 96-bit aléatoire par entrée, auth tag GCM stocké
- **Hashing** des master passwords : bcrypt rounds=12
- **JWT** courte durée (1h), secret 256-bit, vérifié à chaque requête `/api/vault/*`
- **Rate limiting** : 5 tentatives login / 15 min / IP, et 100 req / 15 min global
- **Validation** : `express-validator` sur toutes les entrées (taille, format, types)
- **Helmet** : HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy
- **CSP** au niveau Nginx (frontend)
- **CORS** : origine unique, configurée par `FRONTEND_URL`
- **Token côté client** : stocké en mémoire React (pas localStorage/cookies non-httpOnly), auto-logout sur 401
- **Containers** : utilisateur non-root (`appuser` / `nginx`), `.dockerignore` pour ne jamais embarquer `.env` ou `node_modules`
- **Réseau Docker** : MariaDB sans port exposé (accessible uniquement via le réseau bridge interne)
- **DB user dédié** : pas de `root` en production, droits limités à la base applicative
- **Secrets** : aucun hardcoded, tout via `.env` (gitignored), `.env.example` fourni

## Démarrage

### 1. Cloner et préparer les secrets

```bash
git clone https://github.com/Warifen/DevSecOps.git
cd DevSecOps
cp .env.example .env
```

Générer des secrets forts et les coller dans `.env` :
```bash
# JWT_SECRET et ENCRYPTION_KEY (64 hex chars chacun = 32 bytes)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 2. Lancer

```bash
docker-compose up --build
```

- Frontend : http://localhost
- API : http://localhost/api/health (via reverse-proxy Nginx)
- Backend exposé en direct sur :3001 uniquement en dev (`docker-compose.override.yml`)

### 3. Premier compte

Aller sur http://localhost → **S'inscrire** → email + master password (≥ 8 caractères).

## Endpoints API

| Méthode | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | non | Créer un compte (retourne JWT) |
| POST | `/api/auth/login` | non | Connexion (rate-limited 5/15min) |
| GET | `/api/health` | non | Healthcheck |
| GET | `/api/vault` | JWT | Lister mes entrées |
| GET | `/api/vault/:id` | JWT | Détail (sans le mot de passe) |
| GET | `/api/vault/:id/password` | JWT | Déchiffrer le mot de passe |
| POST | `/api/vault` | JWT | Créer une entrée |
| PUT | `/api/vault/:id` | JWT | Modifier (mot de passe optionnel) |
| DELETE | `/api/vault/:id` | JWT | Supprimer |

## Structure

```
.
├── backend/           # API Express
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   └── utils/crypto.js
│   ├── server.js
│   └── Dockerfile
├── frontend/          # SPA React + Nginx
│   ├── src/
│   │   ├── components/{Auth,Vault,Layout}
│   │   ├── context/
│   │   └── services/
│   ├── Dockerfile
│   └── nginx.conf
├── db/init.sql        # Schéma MariaDB
├── nginx/nginx.conf   # Config http {} de référence
├── docker-compose.yml
├── docker-compose.override.yml  # Dev only — gitignored
└── .env.example
```

## Tests rapides

```bash
# Healthcheck
curl http://localhost/api/health

# Register
curl -X POST http://localhost/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Login (récupère un token)
TOKEN=$(curl -s -X POST http://localhost/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}' | jq -r .token)

# Créer une entrée
curl -X POST http://localhost/api/vault \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"site_name":"GitHub","site_url":"https://github.com","username":"warifen","password":"super-secret","category":"travail"}'

# Lister
curl -H "Authorization: Bearer $TOKEN" http://localhost/api/vault
```

## Roadmap

- [x] Backend + frontend + DB Dockerisés
- [x] Auth JWT + chiffrement AES-256-GCM
- [x] CRUD complet
- [x] Headers sécurité + rate limiting
- [ ] HTTPS / TLS (certbot ou ALB en prod)
- [ ] Infra Terraform AWS (VPC, EC2, SG)
- [ ] CI/CD pipeline avec scan SAST/DAST
- [ ] Backups automatiques de la DB
