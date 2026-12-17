import { isOneOf, isRecord } from './guards.ts';

/** États possibles d'une tâche Proxmox, vus par le dashboard. */
export const TASK_STATES = ['running', 'ok', 'error'] as const;

/** État d'une tâche : en cours, terminée avec succès ou en échec. */
export type TaskState = (typeof TASK_STATES)[number];

/**
 * Suivi d'une tâche Proxmox (démarrage, arrêt…) lancée par le dashboard
 * (`GET /api/proxmox/tasks/:taskId`).
 */
export interface TaskStatusDto {
  /** Identifiant Proxmox de la tâche (UPID). */
  taskId: string;
  state: TaskState;
  /** Message d'échec renvoyé par Proxmox, `null` tant que la tâche n'a pas échoué. */
  error: string | null;
}

/**
 * Vérifie qu'un corps JSON a bien la forme d'un {@link TaskStatusDto}, avant
 * de s'en servir pour suivre une tâche.
 *
 * @param value - Corps JSON de provenance inconnue.
 * @returns `true` si `value` a les trois champs attendus, avec les bons types.
 */
export function isTaskStatusDto(value: unknown): value is TaskStatusDto {
  return (
    isRecord(value) &&
    typeof value.taskId === 'string' &&
    isOneOf(TASK_STATES, value.state) &&
    (value.error === null || typeof value.error === 'string')
  );
}
