import { BadRequestException } from '@nestjs/common';
import { useMockProxmox } from '../proxmox/proxmox.testing.js';
import { TasksService } from './tasks.service.js';

describe('TasksService.getTask', () => {
  const mock = useMockProxmox();
  const service = () => new TasksService(mock.client());

  const UPID = 'UPID:pve:0001A2B3:0C4D5E6F:6763F0A1:vzstart:105:dash@pve!ro:';
  const replyTask = (data: unknown) =>
    mock.replyGet(`/nodes/pve/tasks/${encodeURIComponent(UPID)}/status`, data);

  it('signale une tâche en cours', async () => {
    replyTask({ upid: UPID, status: 'running' });

    await expect(service().getTask(UPID)).resolves.toEqual({
      taskId: UPID,
      state: 'running',
      error: null,
    });
  });

  it('signale une tâche terminée avec succès', async () => {
    replyTask({ upid: UPID, status: 'stopped', exitstatus: 'OK' });

    await expect(service().getTask(UPID)).resolves.toEqual({
      taskId: UPID,
      state: 'ok',
      error: null,
    });
  });

  it('remonte le message d’une tâche en erreur', async () => {
    replyTask({
      upid: UPID,
      status: 'stopped',
      exitstatus: "startup for container '105' failed",
    });

    await expect(service().getTask(UPID)).resolves.toEqual({
      taskId: UPID,
      state: 'error',
      error: "startup for container '105' failed",
    });
  });

  it.each([
    ['une chaîne quelconque', '../../nodes/pve/status'],
    ['une tâche d’un autre nœud', UPID.replace(':pve:', ':pve2:')],
  ])('renvoie 400 sans appeler Proxmox pour %s', async (_label, taskId) => {
    await expect(service().getTask(taskId)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
