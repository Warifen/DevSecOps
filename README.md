# 🔐 Vault — Password Manager DevSecOps

> **Projet final du module DevSecOps** — Coffre-fort de mots de passe sécurisé,
> conçu pour démontrer l'intégration de la sécurité à chaque étape du cycle DevOps :
> code → conteneurs → infrastructure → livraison.

<p align="center">
  <a href="https://devsecopsfinal.duckdns.org"><img alt="Live" src="https://img.shields.io/badge/live-devsecopsfinal.duckdns.org-6366ff?style=for-the-badge&logo=letsencrypt&logoColor=white"></a>
  <img alt="HTTPS" src="https://img.shields.io/badge/HTTPS-TLS%201.3-22d3ee?style=for-the-badge&logo=letsencrypt&logoColor=white">
  <img alt="2FA" src="https://img.shields.io/badge/2FA-email-a855f7?style=for-the-badge&logo=protonmail&logoColor=white">
  <img alt="AES-256-GCM" src="https://img.shields.io/badge/encryption-AES--256--GCM-ec4899?style=for-the-badge&logo=keycdn&logoColor=white">
</p>

---

## 🎯 Le projet

Application web CRUD permettant à un utilisateur de stocker ses identifiants
(site, login, mot de passe, notes, catégorie) **chiffrés** dans une base de données.
Chaque utilisateur n'accède qu'à son propre coffre-fort.

L'enjeu DevSecOps : **prouver qu'on peut livrer rapidement sans sacrifier la sécurité**.
Chaque couche (frontend, API, BDD, conteneurs, réseau, certificat, secrets, emails) est
durcie, testée, et déployée automatiquement.

🌐 **Démo live** : **<https://devsecopsfinal.duckdns.org>**

---

## 🏗️ Architecture

```
                            ┌──────────────────────────┐
                            │  Internet (HTTPS only)   │
                            └────────────┬─────────────┘
                                         │ :443 (TLS 1.2/1.3)
                                         │ Let's Encrypt cert
                                         ▼
┌────────────────────────────────────────────────────────────────┐
│  AWS EC2 (eu-north-1)  ─  SG inbound : SSH:22 / HTTPS:443      │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Docker network « app-network » (bridge privé)           │  │
│  │                                                          │  │
│  │  ┌──────────────────┐   /api    ┌─────────────────────┐  │  │
│  │  │   FRONTEND       │──reverse─►│  BACKEND            │  │  │
│  │  │   Nginx + React  │   proxy   │  Express 4 / Node20 │  │  │
│  │  │   port 443 SSL   │           │  port 3001 (privé)  │  │  │
│  │  └──────────────────┘           └──────────┬──────────┘  │  │
│  │                                            │             │  │
│  │                                            ▼             │  │
│  │                                 ┌─────────────────────┐  │  │
│  │                                 │  MariaDB 10.11      │  │  │
│  │                                 │  port 3306 (jamais  │  │  │
│  │                                 │  exposé hors Docker)│  │  │
│  │                                 └─────────────────────┘  │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                │
│  /etc/letsencrypt  (cert Let's Encrypt, auto-renew via cron)   │
└────────────────────────────────────────────────────────────────┘
                                         │ HTTPS API (port 443)
                                         ▼
                            ┌──────────────────────────┐
                            │  Brevo SMTP/API          │
                            │  (2FA + reset emails)    │
                            └──────────────────────────┘
```

---

## 🛡️ Mesures de sécurité — la grille DevSecOps

### Code (SAST + bonnes pratiques)
| Mesure | Implémentation |
|---|---|
| Pas de secret hardcodé | Tout dans `.env` (gitignored), `.env.example` fourni |
| Validation systématique des entrées | `express-validator` sur **toutes** les routes |
| Sanitisation email | `normalizeEmail()` |
| Limite payload | `express.json({ limit: '10kb' })` |
| Pas de stack-trace en prod | Error handler global qui log mais ne leak pas |
| Headers HTTP durcis | `helmet` (HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy) |
| CSP stricte | `default-src 'self'` au niveau Nginx (pas d'inline JS) |
| CORS restrictif | Origine fixée à `FRONTEND_URL` |
| Trust proxy | `app.set('trust proxy', 1)` — IP réelle pour rate limiting |

### Authentification
| Mesure | Implémentation |
|---|---|
| Hash mot de passe | `bcrypt` rounds = 12 |
| **2FA email obligatoire** | Code 6 chiffres `crypto.randomInt`, hash **SHA-256** en BDD, TTL 5 min, max 5 tentatives |
| Constant-time comparison | `crypto.timingSafeEqual` pour les codes 2FA |
| Constant-time login fail | Hash bcrypt sur email inconnu (anti-énumération) |
| Mot de passe oublié | Token 32 bytes random, hash SHA-256, usage unique, TTL 1h |
| Pas d'énumération email | `forgot-password` retourne toujours 200 |
| JWT courte durée | 1h, secret 256-bit |
| Challenge JWT séparé | Étape 1 → 2 du login transitionne via JWT typé `2fa-challenge` (5 min) |

### Chiffrement applicatif
| Mesure | Implémentation |
|---|---|
| Algorithme | **AES-256-GCM** (chiffrement authentifié) |
| Clé | 256 bits, hex, dans `.env` |
| IV | 96 bits aléatoire **par entrée** (jamais réutilisé) |
| Auth tag GCM | Stocké pour détecter tampering |
| Pas de dépendance | `crypto` natif Node, zéro lib tierce |

### Rate limiting
| Endpoint | Limite |
|---|---|
| Global | 100 req / 15 min / IP |
| `/auth/login` | 5 / 15 min (skip successful) |
| `/auth/verify-2fa` | 10 / 15 min |
| `/auth/forgot-password` | 3 / heure |
| `/auth/reset-password` | 3 / heure |

### Conteneurs
| Mesure | Implémentation |
|---|---|
| Multi-stage build | Image finale = artefact + nginx, **pas de toolchain** |
| User non-root | `appuser` (backend), `nginx` (frontend) |
| `.dockerignore` strict | `.env`, `node_modules`, `.git` jamais copiés dans l'image |
| Healthcheck | `curl /api/health` toutes les 30s |
| Réseau privé | MariaDB sans port exposé hors `app-network` |
| Restart policy | `unless-stopped` |
| Image alpine | Surface d'attaque réduite |
| MariaDB user dédié | Pas de `root` à l'application, droits limités à la base applicative |

### Réseau / TLS
| Mesure | Implémentation |
|---|---|
| **HTTPS uniquement** | Pas de port 80 ouvert, ni au SG ni au conteneur |
| **Let's Encrypt** | Cert auto, validé en **DNS-01** via DuckDNS (pas besoin du port 80) |
| Auto-renewal | `cron` + `--deploy-hook` qui restart Nginx (toutes les 12h, renouvelle si <30j) |
| TLS 1.2 / 1.3 | TLS 1.0 et 1.1 explicitement rejetés |
| Cipher suite | ECDHE+AESGCM, ECDHE+CHACHA20 (forward secrecy) |
| HSTS | `max-age=31536000; includeSubDomains` |
| Session tickets | Désactivés (anti-replay) |
| AWS Security Group | **22 SSH + 443 HTTPS** en inbound, 587 + 443 en outbound |
| Hidden files | `/.env`, `/.git/*` → 404 au niveau Nginx |

### Emails (2FA + reset)
| Mesure | Implémentation |
|---|---|
| Provider | **Brevo** (SMTP relay + API HTTPS supportés) |
| IP whitelist | Brevo n'accepte que les IP autorisées |
| Pas de credentials dans le code | Toutes les variables SMTP dans `.env` |
| Envoi non-bloquant | Le code est persisté en BDD avant l'email (UI ne timeout jamais) |
| Templates HTML responsive | Mêmes couleurs / branding que l'UI |

---

## 🧰 Stack technique

### Frontend
- **React 18** + **Vite 5** — SPA performante, build optimisé (~118 kB JS gzip)
- **Tailwind CSS 3** — design system custom (glassmorphisme + neon gradients)
- **Framer Motion 11** — animations fluides, page transitions, 3D tilt cards
- **Lucide React** — icônes SVG cohérentes
- **Self-hosted fonts** (Inter, Space Grotesk, JetBrains Mono via `@fontsource`) — CSP-safe, pas de CDN externe
- **Axios** — client HTTP avec interceptor 401 → auto-logout

### Backend
- **Node 20** + **Express 4**
- **mysql2/promise** — pool de connexions MariaDB
- **bcryptjs** — hash master password
- **jsonwebtoken** — JWT session + JWT challenge 2FA
- **helmet** — headers sécurité
- **express-validator** — validation/sanitisation
- **express-rate-limit** — protection brute-force
- **nodemailer** — SMTP (Brevo)
- **dotenv** — gestion env

### Base de données
- **MariaDB 10.11** (InnoDB, utf8mb4) — schéma initial via `init.sql`, migrations versionnées dans `db/migrations/`

### Infrastructure
- **Docker** + **Docker Compose v2** — orchestration des 3 conteneurs
- **Nginx 1.25-alpine** — reverse proxy + serveur statique TLS
- **AWS EC2** (t3.micro, Amazon Linux 2023, eu-north-1)
- **DuckDNS** — sous-domaine gratuit (`devsecopsfinal.duckdns.org`)
- **Certbot** + **certbot-dns-duckdns** plugin — TLS Let's Encrypt via DNS-01
- **Brevo** — relais SMTP (300 emails/jour gratuits)

---

## 📁 Structure du projet

```
.
├── backend/                          # API Express
│   ├── src/
│   │   ├── config/db.js              # pool MariaDB + retry au démarrage
│   │   ├── controllers/
│   │   │   ├── auth.controller.js    # register, login (2 étapes), verify-2fa, forgot/reset
│   │   │   └── vault.controller.js   # CRUD vault
│   │   ├── middleware/
│   │   │   ├── auth.js               # vérif JWT
│   │   │   └── validate.js           # express-validator
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   └── vault.routes.js
│   │   ├── utils/
│   │   │   ├── crypto.js             # encrypt/decrypt AES-256-GCM
│   │   │   ├── tokens.js             # génération sécurisée codes/tokens
│   │   │   └── email.js              # nodemailer + Brevo SMTP/API
│   │   └── app.js
│   ├── server.js                     # entrypoint + waitForDb + graceful shutdown
│   ├── Dockerfile                    # multi-stage, non-root, healthcheck
│   └── .dockerignore
│
├── frontend/                         # SPA React + Nginx TLS
│   ├── src/
│   │   ├── components/
│   │   │   ├── Auth/                 # Login (2 steps), Register, Forgot/Reset, OtpInput
│   │   │   ├── Vault/                # VaultList, VaultItem, AddEntry, EditEntry
│   │   │   └── Layout/               # AnimatedBackground, TiltCard, PageTransition, Navbar
│   │   ├── context/AuthContext.jsx   # JWT en mémoire, auto-logout
│   │   ├── services/api.js           # axios + interceptor 401
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css                 # design system (glass, neon, animations)
│   ├── nginx.conf                    # TLS 1.2/1.3, HSTS, CSP, deny dotfiles
│   ├── Dockerfile                    # multi-stage build, expose 443
│   └── .dockerignore
│
├── db/
│   ├── init.sql                      # schéma initial
│   └── migrations/
│       └── 001_add_2fa_and_reset.sql # idempotent, ALTER TABLE IF NOT EXISTS
│
├── docker-compose.yml                # 3 services, healthchecks, volume cert TLS
├── .env.example                      # template (DB, JWT, AES, SMTP, ports)
├── .gitignore                        # .env, node_modules, dist, override
└── README.md
```

---

## 🚀 Déploiement

### Prérequis
- Docker + Docker Compose v2
- Un domaine (DuckDNS gratuit fait l'affaire)
- Un compte SMTP (Brevo gratuit — 300 emails/jour)

### Quick start (local sans HTTPS)

```bash
git clone https://github.com/Warifen/DevSecOps.git
cd DevSecOps

# 1. Générer secrets
cp .env.example .env
node -e "console.log('JWT_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log('ENCRYPTION_KEY=' + require('crypto').randomBytes(32).toString('hex'))"
# Mettre ces valeurs dans .env, ainsi que DB_PASSWORD, DB_ROOT_PASSWORD, SMTP_*

# 2. Lancer
docker compose up -d --build

# 3. Tester
curl http://localhost/api/health
```

### Déploiement HTTPS (production)

Procédure complète avec Let's Encrypt + DuckDNS (sans port 80) :

```bash
# 1. Cloner et configurer
git clone https://github.com/Warifen/DevSecOps.git
cd DevSecOps
cp .env.example .env  # remplir les secrets

# 2. Installer Certbot avec plugin DuckDNS
sudo python3 -m venv /opt/certbot
sudo /opt/certbot/bin/pip install certbot certbot-dns-duckdns
sudo ln -sf /opt/certbot/bin/certbot /usr/local/bin/certbot

echo "dns_duckdns_token = <YOUR_DUCKDNS_TOKEN>" | sudo tee /etc/letsencrypt/duckdns.ini
sudo chmod 600 /etc/letsencrypt/duckdns.ini

# 3. Émettre le certificat (validation par DNS, pas besoin du port 80)
sudo certbot certonly \
  --authenticator dns-duckdns \
  --dns-duckdns-credentials /etc/letsencrypt/duckdns.ini \
  --dns-duckdns-propagation-seconds 30 \
  --register-unsafely-without-email \
  --agree-tos \
  -d <yourdomain>.duckdns.org

# 4. Auto-renewal via cron (twice daily)
sudo tee /etc/cron.d/certbot-renew > /dev/null <<'CRON'
0 3,15 * * * root /opt/certbot/bin/certbot renew --quiet --deploy-hook "cd /home/ec2-user/DevSecOps && /usr/bin/docker compose restart frontend"
CRON

# 5. Lancer le stack
docker compose up -d --build
```

Le conteneur frontend monte `/etc/letsencrypt:/etc/letsencrypt:ro` pour lire le cert.

---

## 🧪 Tests effectués

### Tests fonctionnels (end-to-end, en production)
- ✅ `POST /api/auth/register` → 201 + JWT immédiat
- ✅ `POST /api/auth/login` (étape 1) → 200 + `challenge_token` + email envoyé
- ✅ `POST /api/auth/verify-2fa` (étape 2) → 200 + JWT session
- ✅ `POST /api/auth/forgot-password` → 200 + email avec lien
- ✅ `POST /api/auth/reset-password` → 200 + ancien token invalidé
- ✅ CRUD vault complet (`POST/GET/PUT/DELETE /api/vault`)
- ✅ Decrypt AES-256-GCM roundtrip (`/api/vault/:id/password`)
- ✅ **Isolation multi-utilisateurs** : un user ne peut pas voir/modifier les entrées d'un autre

### Tests sécurité
- ✅ `npm audit --production` : 0 vulnérabilité backend
- ✅ TLS 1.0/1.1 explicitement rejetés
- ✅ HSTS, CSP, X-Frame-Options présents
- ✅ Rate limiting login : 429 après 5 tentatives
- ✅ JWT invalide / expiré → 401
- ✅ Code 2FA invalide → 401, codes consommés après usage
- ✅ Reset token usage unique
- ✅ `/.env` et `/.git/config` → 404 (denied par Nginx)
- ✅ Path traversal bloqué
- ✅ SMTP IP whitelist + auth requise

### Tests infrastructure
- ✅ MariaDB sans port exposé hors Docker
- ✅ Backend non accessible directement (port 3001 interne)
- ✅ `.env` absent des images Docker
- ✅ User non-root dans tous les conteneurs
- ✅ Build reproductible (Dockerfile + `package-lock.json`)
- ✅ Cert renewal `--dry-run` réussi

---

## 📋 API publique

| Méthode | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | non | Créer compte (auto-login) |
| POST | `/api/auth/login` | non | Étape 1 — valide mdp, envoie code 2FA |
| POST | `/api/auth/verify-2fa` | challenge JWT | Étape 2 — valide code, retourne JWT session |
| POST | `/api/auth/forgot-password` | non | Demande lien reset (toujours 200) |
| POST | `/api/auth/reset-password` | token | Définit nouveau mot de passe |
| GET | `/api/health` | non | Healthcheck |
| GET | `/api/vault` | JWT | Liste mes entrées |
| GET | `/api/vault/:id` | JWT | Détail (sans mot de passe) |
| GET | `/api/vault/:id/password` | JWT | Déchiffre le mot de passe |
| POST | `/api/vault` | JWT | Crée une entrée |
| PUT | `/api/vault/:id` | JWT | Met à jour (mot de passe optionnel) |
| DELETE | `/api/vault/:id` | JWT | Supprime |

---

## 🎨 UI / UX

L'interface est volontairement « moderne, fun, rassurante » — l'objectif est de
montrer qu'un projet école peut avoir un niveau de finition pro.

- **Glassmorphisme** + bordures dégradées animées (`bordered-glow`)
- **Fond animé** : mesh gradient + 3 blobs flottants en parallaxe (CSS pur, ~1% CPU)
- **Cartes 3D tilt** qui suivent la souris (perspective CSS via Framer Motion)
- **Page transitions** : blur + slide
- **OTP input** custom : auto-focus, paste support, navigation clavier
- **Strength meter** animé pour le choix de mot de passe
- **Générateur de mot de passe** intégré (crypto-secure, 18 caractères)
- **Toggle reveal** + copie en 1 clic, avec feedback animé

---

## 📜 Historique des commits

| Hash | Description |
|---|---|
| `cab4790` | Initial scaffolding (backend + frontend + DB + Compose) |
| `74eee4b` | Audit DevSecOps — `.dockerignore`, healthchecks, validation, retry DB |
| `baf0bcd` | `HOST_PORT` configurable pour la prod |
| `2c57fa6` | HTTPS-only avec Let's Encrypt + DuckDNS (DNS-01) |
| `a5d232d` | Doc HTTPS + URL live |
| `dd59b2d` | Refonte UI complète — glassmorphisme + 3D motion |
| `53573fe` | 2FA email + mot de passe oublié |
| `6ac69e5` | Fix login timeout + support API Brevo HTTPS |
| `180afe8` | `EMAIL_DEBUG` env pour debug livraison |

---

## 🔄 Pipeline CI/CD & DevSecOps

<p align="center">
  <a href="https://github.com/Warifen/DevSecOps/actions/workflows/security.yml">
    <img alt="Security Pipeline" src="https://github.com/Warifen/DevSecOps/actions/workflows/security.yml/badge.svg">
  </a>
</p>

### Philosophie Shift-Left

La sécurité est intégrée **dès le début du cycle de développement**, avant même qu'une ligne de code atteigne la production.
Chaque `git push` déclenche automatiquement une batterie d'analyses de sécurité — c'est le principe du **shift-left** :
détecter les vulnérabilités au plus tôt, quand elles sont faciles et peu coûteuses à corriger.

### Déclencheurs du pipeline

| Événement | Condition |
|-----------|-----------|
| `push` | Branches `main` et `develop` |
| `pull_request` | Toute PR ouverte vers `main` |
| `schedule` (cron) | Chaque lundi à 06:00 UTC — veille hebdomadaire indépendante des commits |

### Outils intégrés

| # | Outil | Catégorie | Ce qu'il détecte |
|---|-------|-----------|------------------|
| 1 | **npm audit** | SCA — Backend | CVE HIGH/CRITICAL dans les dépendances Node.js du backend |
| 2 | **npm audit** | SCA — Frontend | CVE HIGH/CRITICAL dans React, Vite, Tailwind et autres libs frontend |
| 3 | **Gitleaks** | Secret scanning | Clés API, tokens, mots de passe commités par erreur — dans le code **et tout l'historique git** |
| 4 | **Hadolint** | IaC linting | Mauvaises pratiques dans les Dockerfiles (user non-root, image épinglée, etc.) |
| 5 | **Trivy (filesystem)** | SAST / SCA | CVE dans les manifests + mauvaises configurations IaC du dépôt entier |
| 6 | **Trivy (images)** | Image scanning | CVE dans les packages OS Alpine et applicatifs des images Docker buildées |

### Résultats SARIF → onglet Security

Tous les outils exportent leurs résultats au format **SARIF** (*Static Analysis Results Interchange Format*),
nativement supporté par GitHub dans l'onglet **Security → Code scanning** :

- Vulnérabilités triées par sévérité (CRITICAL → HIGH → MEDIUM → LOW)
- Chaque alerte indique le fichier, la ligne, et la remédiation recommandée
- Historique des runs pour suivre la réduction de la dette de sécurité

### Mises à jour automatiques — Dependabot

Le fichier `.github/dependabot.yml` configure Dependabot pour ouvrir des PRs automatiques chaque lundi :

| Écosystème | Répertoire surveillé |
|------------|----------------------|
| npm | `/backend` |
| npm | `/frontend` |
| Docker | `/` (images Dockerfiles + docker-compose.yml) |
| GitHub Actions | `/` (versions des actions dans les workflows) |

---

## 🚦 Roadmap

- [x] Backend + frontend + DB Dockerisés
- [x] Auth JWT + chiffrement AES-256-GCM
- [x] CRUD complet
- [x] Headers sécurité + rate limiting
- [x] HTTPS / TLS (Let's Encrypt + DNS-01 via DuckDNS)
- [x] 2FA email
- [x] Mot de passe oublié
- [x] UI moderne + animations
- [x] Monitoring/alerting (Prometheus + Grafana + cAdvisor)
- [x] Pipeline CI/CD sécurité (Trivy + Gitleaks + Hadolint + npm audit + Dependabot)
- [ ] Backups automatiques DB + S3
- [ ] Infrastructure-as-code Terraform (VPC, EC2, SG, IAM)

---

## 👤 Auteur

**Warifen** — Projet final du module DevSecOps

---

## 📄 Licence

Projet académique — usage pédagogique uniquement.
