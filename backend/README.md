# Backend — API NestJS

API du Homelab Dashboard : elle interroge Proxmox VE avec un jeton d'API et expose les routes `/api/*` au frontend. Installation, configuration et liste des routes : voir le [README principal](../README.md).

## Organisation

Un dossier par fonctionnalité, chacun avec le découpage habituel de Nest :
`*.controller.ts` (routes) → `*.service.ts` (règles, appels à Proxmox) →
`*.presenter.ts` (conversion des réponses Proxmox en DTO, fonctions pures).
Les tests unitaires sont à côté du code (`*.spec.ts`).

```
src/
├── main.ts, app.module.ts, app.setup.ts   démarrage, préfixe /api, validation globale
├── config/env.ts                          lecture et validation de .env au démarrage
├── common/                                outils sans dépendance : Zod en français, pipes de paramètres
│
├── auth/                                  connexion, JWT, limitation des tentatives      /api/auth/*
├── node/                                  vue d'ensemble et historique du nœud           /api/proxmox/overview, /node/metrics
├── containers/                            détail, historique, actions, configuration    /api/proxmox/containers/*
├── storage/                               disques physiques et stockages                 /api/proxmox/disks, /storages
├── tasks/                                 suivi des tâches Proxmox                       /api/proxmox/tasks/*
│
└── proxmox/                               infrastructure partagée, sans route
    ├── proxmox.client.ts                  le seul code qui appelle l'API Proxmox (auth, délais, erreurs HTTP)
    ├── proxmox-api.types.ts               types bruts des réponses Proxmox
    ├── property-string.ts                 formats texte de Proxmox (`size=8G,mp=/data`…)
    ├── rrd.ts                             historiques RRD, communs au nœud et aux conteneurs
    └── proxmox.testing.ts                 Proxmox simulé pour les tests unitaires
test/                                      tests e2e (Proxmox simulé)
```

Pour ajouter une fonctionnalité : créer un dossier `src/<nom>/` avec module,
controller, service et presenter, importer `ProxmoxModule` dans le module, puis
l'ajouter à `app.module.ts`. Les DTO renvoyés vont dans `packages/shared`.

## Commandes

```bash
npm run start:dev    # développement, rechargement automatique
npm run auth:setup   # génère les variables AUTH_* de .env
npm test             # tests unitaires
npm run test:e2e     # tests de bout en bout
npm run lint
```
