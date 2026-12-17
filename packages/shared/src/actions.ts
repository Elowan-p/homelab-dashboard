// Seul fichier du paquet exécuté au runtime : le back s'en sert pour valider, le front pour griser les boutons.
// Il ne doit contenir que du TypeScript « effaçable » (pas d'enum ni de namespace), car Node retire les types sans compiler.

export const CONTAINER_ACTIONS = ['start', 'shutdown', 'stop', 'reboot'] as const;

// Noms identiques aux routes Proxmox POST /nodes/{node}/lxc/{vmid}/status/{action}
export type ContainerAction = (typeof CONTAINER_ACTIONS)[number];

export function isContainerAction(value: unknown): value is ContainerAction {
  return (CONTAINER_ACTIONS as readonly unknown[]).includes(value);
}

// Un conteneur arrêté ne peut que démarrer ; un conteneur en marche peut s'éteindre, s'arrêter ou redémarrer
export function allowedActions(running: boolean): ContainerAction[] {
  return running ? ['shutdown', 'stop', 'reboot'] : ['start'];
}

export interface TaskStatusDto {
  taskId: string;
  state: 'running' | 'ok' | 'error';
  // Message de Proxmox quand la tâche a échoué, null sinon
  error: string | null;
}

export type ContainerActionResultDto = Pick<TaskStatusDto, 'taskId'>;
