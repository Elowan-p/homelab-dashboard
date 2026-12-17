export const CONTAINER_ACTIONS = ['start', 'shutdown', 'stop', 'reboot'] as const;

export type ContainerAction = (typeof CONTAINER_ACTIONS)[number];

export function isContainerAction(value: unknown): value is ContainerAction {
  return (CONTAINER_ACTIONS as readonly unknown[]).includes(value);
}

export function allowedActions(running: boolean): ContainerAction[] {
  return running ? ['shutdown', 'stop', 'reboot'] : ['start'];
}

export interface TaskStatusDto {
  taskId: string;
  state: 'running' | 'ok' | 'error';
  error: string | null;
}

export type ContainerActionResultDto = Pick<TaskStatusDto, 'taskId'>;
