/**
 * Contrat entre le backend et le frontend : uniquement ce qui transite par
 * l'API (DTO, constantes et type guards). Un fichier par domaine, avec les
 * mêmes noms que les modules du backend et les dossiers du frontend.
 *
 * | Fichier         | Contenu                                              |
 * | --------------- | ---------------------------------------------------- |
 * | `auth.ts`       | connexion et utilisateur courant                     |
 * | `node.ts`       | vue d'ensemble du nœud                               |
 * | `containers.ts` | conteneurs : détail, actions, modification           |
 * | `storage.ts`    | stockages Proxmox et disques physiques               |
 * | `tasks.ts`      | suivi des tâches Proxmox                             |
 * | `metrics.ts`    | historiques CPU / mémoire / réseau                   |
 * | `common.ts`     | types génériques (occupation, résultat d'un appel)   |
 * | `guards.ts`     | type guards génériques                               |
 *
 * @packageDocumentation
 */
export type * from './auth.ts';
export type * from './common.ts';
export type * from './node.ts';
export type * from './storage.ts';
export * from './containers.ts';
export * from './guards.ts';
export * from './metrics.ts';
export * from './tasks.ts';
