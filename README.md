# Homelab Dashboard

Tableau de bord web pour surveiller et piloter un serveur **Proxmox VE** et ses conteneurs LXC.

- **Accueil** : charge CPU et mémoire du nœud, liste des conteneurs avec leur historique CPU de la dernière heure, alertes quand un stockage est inaccessible.
- **Conteneurs** : fiche détaillée (ressources, réseau, points de montage, configuration), historique CPU / mémoire / réseau sur une heure, un jour ou une semaine.
- **Actions** : démarrer, éteindre proprement, arrêter ou redémarrer un conteneur, avec suivi de la tâche Proxmox jusqu'à la fin.
- **Configuration** : modifier les cœurs, la mémoire, le swap, le démarrage automatique et les notes d'un conteneur.
- **Stockage** : disques physiques (type, état SMART, usure) et stockages Proxmox (occupation, chemin, contenu).
- **Connexion** obligatoire, avec un compte unique et un nombre limité de tentatives.

## Architecture

Monorepo npm (workspaces) en TypeScript strict :

```
homelab-dashboard/
├── packages/shared/   @homelab/shared : contrat de l'API (DTO, constantes, type guards)
├── backend/           API NestJS : appelle Proxmox et expose /api/*
└── frontend/          SvelteKit : pages rendues côté serveur, appelle le backend
```

```
Navigateur ──► frontend (SvelteKit) ──► backend (NestJS) ──► API Proxmox VE
              cookie de session      JWT Bearer            jeton d'API Proxmox
```

Le code est rangé **par domaine**, avec les mêmes noms dans les trois paquets :

| Domaine     | `packages/shared/src/` | `backend/src/`   | `frontend/src/lib/`                      |
| ----------- | ---------------------- | ---------------- | ---------------------------------------- |
| Connexion   | `auth.ts`              | `auth/`          | `server/auth.ts`, `server/session.ts`    |
| Nœud        | `node.ts`              | `node/`          | `node/`, `server/node.ts`                |
| Conteneurs  | `containers.ts`        | `containers/`    | `containers/`, `server/containers.ts`    |
| Stockage    | `storage.ts`           | `storage/`       | `storage/`, `server/storage.ts`          |
| Tâches      | `tasks.ts`             | `tasks/`         | `containers/tasks.ts`, `server/tasks.ts` |
| Historiques | `metrics.ts`           | `proxmox/rrd.ts` | `metrics/`                               |

- **`packages/shared`** ne contient que le contrat de l'API : les deux applications importent les mêmes types, donc une modification d'un DTO casse la compilation des deux côtés.
- **Backend** : chaque module suit le découpage controller → service → presenter. Le service applique les règles et appelle Proxmox via `ProxmoxClient` (`backend/src/proxmox/`, seul code qui parle à Proxmox) ; le presenter (fonctions pures) convertit les réponses brutes en DTO. Les corps de requête sont validés avec **Zod** (`@Body({ schema })` et le `StandardSchemaValidationPipe` de Nest).
- **Frontend** : les pages chargent leurs données avec les fonctions de `lib/server/` et les affichent avec les composants du dossier du domaine. Le JWT est gardé dans un cookie `httpOnly`, et `hooks.server.ts` l'ajoute à chaque appel vers le backend. Le navigateur ne parle jamais directement au backend.

Le détail de chaque application est dans [backend/README.md](backend/README.md) et [frontend/README.md](frontend/README.md).

## Prérequis

- Node.js 24 ou plus récent, et npm.
- Un serveur Proxmox VE et un **jeton d'API** (Datacenter › Permissions › API Tokens). Droits conseillés :

  | Fonction                                       | Droits                                                              |
  | ---------------------------------------------- | ------------------------------------------------------------------- |
  | Lecture (nœud, conteneurs, disques, stockages) | rôle `PVEAuditor` sur `/`                                           |
  | Actions (démarrer, arrêter…)                   | `VM.PowerMgmt` sur `/vms`                                           |
  | Modification de la configuration               | `VM.Config.CPU`, `VM.Config.Memory`, `VM.Config.Options` sur `/vms` |

  Sans un droit, la fonction correspondante répond « Proxmox refuse : le jeton du dashboard n'a pas les droits nécessaires ».

## Installation

```bash
npm install
```

### Backend

```bash
cp backend/.env.example backend/.env
npm run auth:setup -w backend
```

`auth:setup` demande un identifiant et un mot de passe (12 caractères minimum), puis affiche trois lignes `AUTH_*` à coller dans `backend/.env`. Complétez ensuite les variables Proxmox :

| Variable                                    | Rôle                                                                      |
| ------------------------------------------- | ------------------------------------------------------------------------- |
| `PROXMOX_URL`                               | URL de l'API, par exemple `https://192.168.1.10:8006`                     |
| `PROXMOX_NODE`                              | Nom du nœud, par exemple `pve`                                            |
| `PROXMOX_TOKEN_ID` / `PROXMOX_TOKEN_SECRET` | Jeton d'API (`utilisateur@realm!nom` et son secret)                       |
| `PROXMOX_INSECURE_TLS`                      | `true` pour accepter le certificat auto-signé de Proxmox                  |
| `PROTECTED_VMIDS`                           | Conteneurs sur lesquels le dashboard refuse d'agir, par exemple `100,101` |
| `AUTH_SESSION_TTL`                          | Durée d'une session : `30m`, `12h`, `7d` (12h par défaut)                 |
| `PORT`                                      | Port du backend (3000 par défaut)                                         |

Le backend vérifie ces variables au démarrage et refuse de démarrer, avec un message explicite, s'il en manque une ou si son format est invalide.

### Frontend

```bash
cp frontend/.env.example frontend/.env
```

`API_URL` donne l'URL du backend, sans `/api` (par défaut `http://localhost:3000`).

## Lancement

Dans deux terminaux :

```bash
npm run start:dev -w backend   # API sur http://localhost:3000/api
npm run dev -w frontend        # interface sur http://localhost:5173
```

Pour la production :

```bash
npm run build -w backend && npm run start:prod -w backend
npm run build -w frontend && npm run preview -w frontend
```

## API

Toutes les routes sont sous `/api` et exigent `Authorization: Bearer <jwt>`, sauf la connexion.

| Méthode | Route                                             | Description                                                                   |
| ------- | ------------------------------------------------- | ----------------------------------------------------------------------------- |
| `POST`  | `/auth/login`                                     | Connexion : `{ username, password }` → `{ accessToken, expiresIn, username }` |
| `GET`   | `/auth/me`                                        | Utilisateur du jeton                                                          |
| `GET`   | `/proxmox/overview`                               | Nœud, conteneurs et stockages                                                 |
| `GET`   | `/proxmox/node/metrics?timeframe=hour\|day\|week` | Historique du nœud                                                            |
| `GET`   | `/proxmox/containers/:id`                         | Détail d'un conteneur                                                         |
| `GET`   | `/proxmox/containers/:id/metrics?timeframe=…`     | Historique d'un conteneur                                                     |
| `POST`  | `/proxmox/containers/:id/actions`                 | `{ action: "start" \| "shutdown" \| "stop" \| "reboot" }` → `202 { taskId }`  |
| `PUT`   | `/proxmox/containers/:id/config`                  | Modification partielle de la configuration → `204`                            |
| `GET`   | `/proxmox/tasks/:taskId`                          | État d'une tâche : `running`, `ok` ou `error`                                 |
| `GET`   | `/proxmox/disks`                                  | Disques physiques                                                             |
| `GET`   | `/proxmox/storages`                               | Stockages et leur configuration                                               |

Les erreurs suivent le format de Nest, avec un message en français : `{ statusCode, message, error }`.

## Tests et qualité

```bash
npm test -w @homelab/shared      # type guards partagés
npm test -w backend              # tests unitaires (service, presenter, configuration)
npm run test:e2e -w backend      # tests de bout en bout, Proxmox simulé
npm test -w frontend             # logique, routes serveur et composants
npm run lint -w backend && npm run lint -w frontend
npm run check -w frontend        # vérification des types Svelte
```

Les tests n'appellent jamais un vrai Proxmox : les réponses sont simulées avec le `MockAgent` d'undici.

## Documentation du code

Le code est documenté en **TSDoc** (`/** … */` avec `@param`, `@returns`, `@throws`, `@typeParam`). Les éditeurs l'affichent au survol. Points d'entrée conseillés :

- `packages/shared/src/` : le contrat de l'API ;
- `backend/src/proxmox/proxmox.client.ts` : les appels à Proxmox et leurs erreurs ;
- `backend/src/containers/` : le module le plus complet (lecture, actions, modification) ;
- `frontend/src/lib/server/backend.ts` : le client du backend côté frontend.
