import { useMockProxmox } from '../proxmox/proxmox.testing.js';
import { NodeService } from './node.service.js';

describe('NodeService', () => {
  const mock = useMockProxmox();
  const service = () => new NodeService(mock.client());

  it('assemble la vue d’ensemble à partir de trois appels', async () => {
    mock.replyGet('/nodes/pve/status', {
      cpu: 0.5,
      memory: { used: 1, total: 2 },
      uptime: 60,
    });
    mock.replyGet('/nodes/pve/lxc', [{ vmid: 101, status: 'running' }]);
    mock.replyGet('/nodes/pve/storage', [
      { storage: 'local', type: 'dir', active: 1 },
    ]);

    await expect(service().getOverview()).resolves.toMatchObject({
      name: 'pve',
      cpuPercent: 50,
      containers: [{ id: 101 }],
      storages: [{ name: 'local' }],
    });
    mock.agent().assertNoPendingInterceptors();
  });

  it('demande l’historique du nœud', async () => {
    mock.replyGet('/nodes/pve/rrddata?timeframe=week&cf=AVERAGE', [
      { time: 60, cpu: 0.5, memused: 1, memtotal: 2, netin: 3, netout: 4 },
    ]);

    expect(await service().getMetrics('week')).toHaveLength(1);
    mock.agent().assertNoPendingInterceptors();
  });
});
