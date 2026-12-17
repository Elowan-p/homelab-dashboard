# Frontend — SvelteKit

Interface du Homelab Dashboard. Les pages sont rendues côté serveur et appellent le backend avec le JWT gardé dans un cookie `httpOnly`. Installation et configuration : voir le [README principal](../README.md).

## Organisation

`src/lib` est rangé par domaine, avec les mêmes noms que les modules du
backend et les fichiers de `packages/shared` : `node`, `containers`,
`storage`. Ce qui ne s'exécute que sur le serveur est dans `lib/server/`
(SvelteKit refuse de l'importer côté navigateur).

```
src/
├── hooks.server.ts         contrôle de la session, ajout du JWT aux appels au backend
├── env.ts                  variable API_URL, vérifiée au démarrage
├── routes/                 pages : elles chargent les données (lib/server) et assemblent les composants
│   ├── +page.*             accueil : nœud, conteneurs, alertes de stockage
│   ├── conteneurs/         liste, puis [id]/ : fiche, actions et modification de la configuration
│   ├── stockage/           disques et stockages
│   ├── connexion/, deconnexion/
│   └── taches/[taskId]/    suivi d'une tâche Proxmox, interrogé depuis le navigateur
└── lib/
    ├── server/             appels au backend, un fichier par domaine
    │   ├── backend.ts      appel générique : délai, erreurs, redirection si la session expire
    │   ├── auth.ts, node.ts, containers.ts, storage.ts, tasks.ts
    │   ├── overview.ts     chargement de la vue d'ensemble (accueil, liste des conteneurs)
    │   ├── container-config-form.ts   lecture du formulaire de configuration
    │   └── session.ts      cookie de session
    ├── node/               carte du nœud
    ├── containers/         liste, fiche, actions, configuration ; suivi des tâches (tasks.ts)
    ├── storage/            listes des stockages et des disques, alertes et libellés
    ├── metrics/            graphiques : périodes (history.ts), géométrie (chart.ts), composants
    ├── ui/                 composants génériques, mise en forme (format.ts), notifications
    └── http.ts             lecture des messages d'erreur du backend
```

Les types de l'API s'importent directement depuis `@homelab/shared`.

## Commandes

```bash
npm run dev     # http://localhost:5173
npm run check   # vérification des types
npm test        # tests unitaires et de composants
npm run lint
```
