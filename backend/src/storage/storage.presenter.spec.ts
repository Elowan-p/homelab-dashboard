import {
  presentDisk,
  presentDiskHealth,
  presentDisks,
  presentStorage,
  presentMountTarget,
  presentStorageDetails,
} from './storage.presenter.js';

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

describe('presentDisk', () => {
  it('convertit un SSD SATA sain et calcule son usure', () => {
    expect(
      presentDisk({
        devpath: '/dev/sda',
        model: 'Samsung SSD 870 EVO 500GB',
        serial: 'S6PXNX0T123456',
        size: 500_107_862_016,
        type: 'ssd',
        health: 'PASSED',
        wearout: 97,
        used: 'LVM',
      }),
    ).toEqual({
      devPath: '/dev/sda',
      model: 'Samsung SSD 870 EVO 500GB',
      serial: 'S6PXNX0T123456',
      sizeBytes: 500_107_862_016,
      kind: 'ssd',
      health: 'ok',
      wearPercent: 3,
      usedBy: 'LVM',
    });
  });

  it('accepte un disque USB sans SMART : état unknown, usure inconnue', () => {
    expect(
      presentDisk({
        devpath: '/dev/sdb',
        model: 'Expansion HDD',
        vendor: 'Seagate',
        size: 4_000_787_030_016,
        type: 'usb',
        health: 'UNKNOWN',
        wearout: 'N/A',
        used: 'mounted',
      }),
    ).toMatchObject({
      kind: 'usb',
      health: 'unknown',
      wearPercent: null,
      usedBy: 'mounted',
    });
  });

  it("se rabat sur le fabricant sans modèle et laisse null ce que Proxmox n'a pas donné", () => {
    expect(
      presentDisk({
        devpath: '/dev/sdc',
        vendor: 'JMicron ',
        size: 1,
        model: '  ',
      }),
    ).toEqual({
      devPath: '/dev/sdc',
      model: 'JMicron',
      serial: null,
      sizeBytes: 1,
      kind: 'unknown',
      health: 'unknown',
      wearPercent: null,
      usedBy: null,
    });
  });

  it('range un NVMe parmi les SSD', () => {
    expect(
      presentDisk({ devpath: '/dev/nvme0n1', size: 1, type: 'nvme' }).kind,
    ).toBe('ssd');
  });
});

describe('presentDiskHealth', () => {
  it.each([
    ['PASSED', 'ok'],
    ['OK', 'ok'],
    ['passed', 'ok'],
    [undefined, 'unknown'],
    ['', 'unknown'],
    ['UNKNOWN', 'unknown'],
    ['FAILED!', 'warning'],
    ['FAILING_NOW', 'warning'],
  ] as const)('« %s » donne %s', (raw, expected) => {
    expect(presentDiskHealth(raw)).toBe(expected);
  });
});

describe('presentDisks', () => {
  it('trie par chemin, sdb avant sdaa et nvme0n2 avant nvme0n10', () => {
    const disk = (devpath: string) => ({ devpath, size: 1 });
    expect(
      presentDisks([
        disk('/dev/sdaa'),
        disk('/dev/nvme0n10'),
        disk('/dev/sdb'),
        disk('/dev/nvme0n2'),
      ]).map((d) => d.devPath),
    ).toEqual(['/dev/nvme0n2', '/dev/nvme0n10', '/dev/sdaa', '/dev/sdb']);
  });
});

describe('presentStorageDetails', () => {
  it('complète un stockage actif avec son chemin et son contenu', () => {
    expect(
      presentStorageDetails(
        [
          {
            storage: 'local',
            type: 'dir',
            active: 1,
            enabled: 1,
            content: 'iso,vztmpl,backup',
            used: 10,
            total: 100,
          },
        ],
        [{ storage: 'local', type: 'dir', path: '/var/lib/vz' }],
      ),
    ).toEqual([
      {
        name: 'local',
        type: 'dir',
        active: true,
        usage: { usedBytes: 10, totalBytes: 100 },
        enabled: true,
        path: '/var/lib/vz',
        isMountpoint: false,
        remountable: false,
        content: ['iso', 'vztmpl', 'backup'],
      },
    ]);
  });

  it('signale un disque USB démonté : stockage actif dans la config mais inactif sur le nœud', () => {
    const [storex] = presentStorageDetails(
      [
        {
          storage: 'STOREX',
          type: 'dir',
          active: 0,
          enabled: 1,
          content: 'backup',
        },
      ],
      [
        {
          storage: 'STOREX',
          type: 'dir',
          path: '/mnt/storex',
          is_mountpoint: 'yes',
          content: 'backup',
        },
      ],
    );

    expect(storex).toEqual({
      name: 'STOREX',
      type: 'dir',
      active: false,
      usage: null,
      enabled: true,
      path: '/mnt/storex',
      isMountpoint: true,
      remountable: false,
      content: ['backup'],
    });
  });

  it.each([
    ['yes', true],
    ['1', true],
    [1, true],
    ['/mnt/storex', true],
    ['no', false],
    ['0', false],
    [undefined, false],
  ] as const)('is_mountpoint « %s » donne %s', (raw, expected) => {
    const [storage] = presentStorageDetails(
      [{ storage: 's', type: 'dir', active: 1 }],
      [{ storage: 's', type: 'dir', is_mountpoint: raw }],
    );
    expect(storage.isMountpoint).toBe(expected);
  });

  it('garde un stockage désactivé et un stockage sans configuration lisible', () => {
    const storages = presentStorageDetails(
      [
        { storage: 'old-nas', type: 'nfs', active: 0, enabled: 0 },
        { storage: 'zfs', type: 'zfspool', active: 1 },
      ],
      [],
    );

    expect(storages).toEqual([
      expect.objectContaining({ name: 'old-nas', enabled: false, path: null }),
      expect.objectContaining({
        name: 'zfs',
        enabled: true,
        path: null,
        isMountpoint: false,
        content: [],
      }),
    ]);
  });
});

describe('presentMountTarget', () => {
  it('remonte le répertoire du stockage, ou le chemin donné par is_mountpoint', () => {
    const config = { storage: 's', type: 'dir', path: '/mnt/storex/media' };
    expect(presentMountTarget({ ...config, is_mountpoint: 'yes' })).toBe(
      '/mnt/storex/media',
    );
    expect(
      presentMountTarget({ ...config, is_mountpoint: '/mnt/storex' }),
    ).toBe('/mnt/storex');
    expect(presentMountTarget({ ...config, is_mountpoint: 'no' })).toBeNull();
    expect(presentMountTarget(undefined)).toBeNull();
  });
});

describe('remountable', () => {
  const config = {
    storage: 'STOREX',
    type: 'dir',
    path: '/mnt/storex',
    is_mountpoint: 'yes',
  };
  const remountable = (
    node: { active: 0 | 1; enabled?: 0 | 1 },
    remountEnabled = true,
    cfg: typeof config | { storage: string; type: string } = config,
  ) =>
    presentStorageDetails(
      [{ storage: 'STOREX', type: 'dir', ...node }],
      [cfg],
      remountEnabled,
    )[0].remountable;

  it('propose de remonter un point de montage activé mais démonté', () => {
    expect(remountable({ active: 0, enabled: 1 })).toBe(true);
  });

  it('ne le propose ni monté, ni désactivé, ni sans is_mountpoint, ni sans SSH', () => {
    expect(remountable({ active: 1 })).toBe(false);
    expect(remountable({ active: 0, enabled: 0 })).toBe(false);
    expect(
      remountable({ active: 0 }, true, { storage: 'STOREX', type: 'dir' }),
    ).toBe(false);
    expect(remountable({ active: 0 }, false)).toBe(false);
  });
});
