import {
  presentContainer,
  presentNodeOverview,
  presentStorage,
} from './proxmox.presenter.js';
import type { PveLxc, PveNodeStatus } from './proxmox.types.js';

describe('presentContainer', () => {
  it('convertit un conteneur en marche', () => {
    const lxc: PveLxc = {
      vmid: '101',
      name: 'adguard',
      status: 'running',
      cpu: 0.0437,
      mem: 100,
      maxmem: 512,
      uptime: 600,
    };

    expect(presentContainer(lxc)).toEqual({
      id: 101,
      name: 'adguard',
      running: true,
      cpuPercent: 4.4,
      memory: { usedBytes: 100, totalBytes: 512 },
      uptimeSeconds: 600,
    });
  });

  it('remplit les champs absents pour un conteneur arrêté sans nom', () => {
    expect(presentContainer({ vmid: 105, status: 'stopped' })).toEqual({
      id: 105,
      name: 'CT 105',
      running: false,
      cpuPercent: 0,
      memory: { usedBytes: 0, totalBytes: 0 },
      uptimeSeconds: 0,
    });
  });
});

describe('presentStorage', () => {
  it("expose l'usage quand Proxmox le fournit", () => {
    expect(
      presentStorage({
        storage: 'local',
        type: 'dir',
        active: 1,
        used: 10,
        total: 100,
      }),
    ).toEqual({
      name: 'local',
      type: 'dir',
      active: true,
      usage: { usedBytes: 10, totalBytes: 100 },
    });
  });

  it('renvoie un usage null pour un stockage inactif sans chiffres, même à 0 octet utilisé', () => {
    expect(
      presentStorage({ storage: 'nas', type: 'nfs', active: 0 }),
    ).toMatchObject({
      active: false,
      usage: null,
    });
    expect(
      presentStorage({
        storage: 'vide',
        type: 'dir',
        active: 1,
        used: 0,
        total: 100,
      }).usage,
    ).toEqual({ usedBytes: 0, totalBytes: 100 });
  });
});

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
