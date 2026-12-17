/**
 * Lecture des identifiants de tâche (UPID) et conversion de l'état d'une
 * tâche Proxmox en DTO. Fonctions pures, testées dans `tasks.presenter.spec.ts`.
 *
 * @packageDocumentation
 */
import type { TaskStatusDto } from '@homelab/shared';
import type { PveTaskStatus } from '../proxmox/proxmox-api.types.js';

/** Format d'un UPID : `UPID:<nœud>:<pid>:<pstart>:<début>:<type>:<id>:<utilisateur>:`. */
const UPID_PATTERN =
  /^UPID:([A-Za-z0-9.-]+):[0-9A-F]{8,}:[0-9A-F]{8,}:[0-9A-F]{8,}:[\w-]+:[^:/\s]*:[^:/\s]+:$/;

/**
 * Extrait le nom du nœud d'un identifiant de tâche.
 *
 * @param upid - Identifiant reçu du client.
 * @returns Le nœud, ou `null` si l'identifiant est malformé.
 */
export function upidNode(upid: string): string | null {
  return UPID_PATTERN.exec(upid)?.[1] ?? null;
}

/** État d'une tâche. Une tâche terminée avec des avertissements compte comme réussie. */
export function presentTaskStatus(task: PveTaskStatus): TaskStatusDto {
  if (task.status === 'running') {
    return { taskId: task.upid, state: 'running', error: null };
  }
  const exit = task.exitstatus ?? '';
  const ok = exit === 'OK' || exit.startsWith('WARNINGS');
  return {
    taskId: task.upid,
    state: ok ? 'ok' : 'error',
    error: ok ? null : exit || 'La tâche a échoué sans message',
  };
}
