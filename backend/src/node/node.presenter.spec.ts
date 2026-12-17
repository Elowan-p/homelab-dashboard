import type { PveNodeStatus } from '../proxmox/proxmox-api.types.js';
import { presentNodeOverview } from './node.presenter.js';

describe('presentNodeOverview', () => {
  const status: PveNodeStatus = {
    cpu: 0.125,
    memory: { used: 4_000, total: 16_000 },
    uptime: 3_600,
  };

  it('assemble la vue du nœud et trie les conteneurs par id', () => {
    const overview = presentNodeOverview(
      'pve',
      status,
      [
        { vmid: 200, status: 'running' },
        { vmid: 101, status: 'stopped' },
      ],
      [{ storage: 'local', type: 'dir', active: 1 }],
    );

    expect(overview).toMatchObject({
      name: 'pve',
      cpuPercent: 12.5,
      memory: { usedBytes: 4_000, totalBytes: 16_000 },
      uptimeSeconds: 3_600,
      storages: [{ name: 'local', usage: null }],
    });
    expect(overview.containers.map((c) => c.id)).toEqual([101, 200]);
  });
});
