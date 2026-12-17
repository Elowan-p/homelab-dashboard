import {
  parseSize,
  presentContainer,
  presentContainerDetail,
  presentContainerMetrics,
  presentDisk,
  presentDiskHealth,
  presentDisks,
  presentInterfaces,
  presentMountPoints,
  presentNodeMetrics,
  presentNodeOverview,
  presentStorage,
  presentStorageDetails,
  toPveConfigUpdate,
} from './proxmox.presenter.js';
import type {
  PveLxc,
  PveLxcConfig,
  PveLxcInterface,
  PveLxcStatus,
  PveNodeStatus,
} from './proxmox.types.js';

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

describe('parseSize', () => {
  it('convertit les unités binaires de Proxmox', () => {
    expect(parseSize('8G')).toBe(8 * 1024 ** 3);
    expect(parseSize('512M')).toBe(512 * 1024 ** 2);
    expect(parseSize('1.5T')).toBe(1.5 * 1024 ** 4);
    expect(parseSize('4096')).toBe(4096);
    expect(parseSize('beaucoup')).toBeNull();
  });
});

describe('presentContainerDetail', () => {
  // Réponses Proxmox réelles, simplifiées, pour Jellyfin en marche avec le disque STOREX monté
  const runningStatus: PveLxcStatus = {
    vmid: 105,
    name: 'jellyfin',
    status: 'running',
    cpu: 0.021,
    cpus: 4,
    mem: 1_000,
    maxmem: 4_000,
    swap: 10,
    maxswap: 512,
    disk: 3_000,
    maxdisk: 8_000,
    netin: 123_456,
    netout: 654_321,
    uptime: 86_400,
  };

  const jellyfinConfig: PveLxcConfig = {
    hostname: 'jellyfin',
    ostype: 'debian',
    arch: 'amd64',
    cores: 4,
    memory: 4096,
    swap: 512,
    unprivileged: 1,
    onboot: 1,
    features: 'nesting=1,keyctl=0,mount=nfs;cifs',
    tags: 'media;streaming',
    rootfs: 'local-lvm:vm-105-disk-0,size=8G',
    mp1: 'local-lvm:vm-105-disk-1,mp=/var/cache/jellyfin,backup=1,size=16G',
    mp0: '/mnt/storex,mp=/media/storex',
    mp2: 'volume=/mnt/photos,mp=/media/photos,ro=1',
    net0: 'name=eth0,bridge=vmbr0,firewall=1,gw=192.168.1.1,hwaddr=BC:24:11:AA:BB:CC,ip=192.168.1.50/24,type=veth',
    description: 'Serveur multimédia\n',
    digest: 'abc123',
  };

  const liveInterfaces: PveLxcInterface[] = [
    {
      name: 'lo',
      hwaddr: '00:00:00:00:00:00',
      inet: '127.0.0.1/8',
      inet6: '::1/128',
    },
    {
      name: 'eth0',
      hwaddr: 'bc:24:11:aa:bb:cc',
      inet: '192.168.1.50/24',
      inet6: 'fe80::be24:11ff:feaa:bbcc/64',
    },
  ];

  it('assemble le statut, la config et les interfaces', () => {
    const detail = presentContainerDetail(
      runningStatus,
      jellyfinConfig,
      liveInterfaces,
    );

    expect(detail).toMatchObject({
      id: 105,
      name: 'jellyfin',
      running: true,
      cpuPercent: 2.1,
      memory: { usedBytes: 1_000, totalBytes: 4_000 },
      disk: { usedBytes: 3_000, totalBytes: 8_000 },
      swap: { usedBytes: 10, totalBytes: 512 },
      network: { inBytes: 123_456, outBytes: 654_321 },
      uptimeSeconds: 86_400,
    });
    expect(detail.config).toEqual({
      hostname: 'jellyfin',
      osType: 'debian',
      arch: 'amd64',
      cores: 4,
      memoryMb: 4096,
      swapMb: 512,
      unprivileged: true,
      onBoot: true,
      features: ['nesting', 'mount=nfs;cifs'],
      tags: ['media', 'streaming'],
      nameserver: null,
      searchDomain: null,
      description: 'Serveur multimédia',
    });
  });

  it('liste rootfs puis les points de montage dans l’ordre, bind mounts et volumes', () => {
    const { mountPoints } = presentContainerDetail(
      runningStatus,
      jellyfinConfig,
      liveInterfaces,
    );

    expect(mountPoints).toEqual([
      {
        key: 'rootfs',
        source: 'local-lvm:vm-105-disk-0',
        storage: 'local-lvm',
        path: '/',
        readOnly: false,
        sizeBytes: 8 * 1024 ** 3,
      },
      {
        key: 'mp0',
        source: '/mnt/storex',
        storage: null,
        path: '/media/storex',
        readOnly: false,
        sizeBytes: null,
      },
      {
        key: 'mp1',
        source: 'local-lvm:vm-105-disk-1',
        storage: 'local-lvm',
        path: '/var/cache/jellyfin',
        readOnly: false,
        sizeBytes: 16 * 1024 ** 3,
      },
      {
        key: 'mp2',
        source: '/mnt/photos',
        storage: null,
        path: '/media/photos',
        readOnly: true,
        sizeBytes: null,
      },
    ]);
  });

  it('trie mp10 après mp2', () => {
    const keys = presentMountPoints({
      mp10: '/mnt/a,mp=/a',
      mp2: '/mnt/b,mp=/b',
      rootfs: 'local:105/vm-105-disk-0.raw,size=4G',
    }).map((m) => m.key);

    expect(keys).toEqual(['rootfs', 'mp2', 'mp10']);
  });

  it('complète l’interface déclarée avec les adresses réelles, sans lien local', () => {
    const { interfaces } = presentContainerDetail(
      runningStatus,
      jellyfinConfig,
      liveInterfaces,
    );

    expect(interfaces).toEqual([
      {
        name: 'eth0',
        bridge: 'vmbr0',
        macAddress: 'BC:24:11:AA:BB:CC',
        ipv4Config: '192.168.1.50/24',
        ipv6Config: null,
        gateway: '192.168.1.1',
        addresses: ['192.168.1.50/24'],
      },
    ]);
  });

  it('lit toutes les adresses quand Proxmox fournit ip-addresses', () => {
    const [eth0] = presentInterfaces(
      { net0: 'name=eth0,bridge=vmbr0,ip=dhcp,ip6=auto' },
      [
        {
          name: 'eth0',
          inet: '192.168.1.60/24',
          'ip-addresses': [
            {
              'ip-address': '192.168.1.60',
              'ip-address-type': 'inet',
              prefix: 24,
            },
            {
              'ip-address': '2a01:db8::60',
              'ip-address-type': 'inet6',
              prefix: 64,
            },
            { 'ip-address': 'fe80::1', 'ip-address-type': 'inet6', prefix: 64 },
          ],
        },
      ],
    );

    expect(eth0).toMatchObject({
      ipv4Config: 'dhcp',
      ipv6Config: 'auto',
      addresses: ['192.168.1.60/24', '2a01:db8::60/64'],
    });
  });

  it('remplit les champs absents d’une config minimale', () => {
    const detail = presentContainerDetail(
      { vmid: '110', status: 'running' },
      {},
      null,
    );

    expect(detail).toMatchObject({
      id: 110,
      name: 'CT 110',
      disk: { usedBytes: 0, totalBytes: 0 },
      swap: { usedBytes: 0, totalBytes: 0 },
      network: { inBytes: 0, outBytes: 0 },
      interfaces: [],
      mountPoints: [],
    });
    expect(detail.config).toEqual({
      hostname: null,
      osType: null,
      arch: null,
      cores: null,
      memoryMb: 512,
      swapMb: 512,
      unprivileged: false,
      onBoot: false,
      features: [],
      tags: [],
      nameserver: null,
      searchDomain: null,
      description: null,
    });
  });

  it('garde la config d’un conteneur arrêté, sans adresses réelles ni mesures', () => {
    const detail = presentContainerDetail(
      {
        vmid: 105,
        name: 'jellyfin',
        status: 'stopped',
        maxmem: 4_000,
        maxdisk: 8_000,
      },
      jellyfinConfig,
      null,
    );

    expect(detail).toMatchObject({
      running: false,
      cpuPercent: 0,
      uptimeSeconds: 0,
      memory: { usedBytes: 0, totalBytes: 4_000 },
      disk: { usedBytes: 0, totalBytes: 8_000 },
    });
    expect(detail.interfaces).toEqual([
      expect.objectContaining({
        name: 'eth0',
        ipv4Config: '192.168.1.50/24',
        addresses: [],
      }),
    ]);
    expect(detail.mountPoints.map((m) => m.source)).toContain('/mnt/storex');
  });
});

describe('presentContainerMetrics', () => {
  it('convertit les unités : secondes en millisecondes, fraction de CPU en pourcentage', () => {
    expect(
      presentContainerMetrics([
        {
          time: 1_734_000_000,
          cpu: 0.0437,
          mem: 268_435_456.4,
          maxmem: 536_870_912,
          netin: 1_234.6,
          netout: 99.2,
        },
      ]),
    ).toEqual([
      {
        time: 1_734_000_000_000,
        cpuPercent: 4.4,
        memory: { usedBytes: 268_435_456, totalBytes: 536_870_912 },
        netInBytesPerSecond: 1_235,
        netOutBytesPerSecond: 99,
      },
    ]);
  });

  it('retire les points vides (conteneur arrêté) et garde l’ordre des autres', () => {
    const measured = {
      cpu: 0.5,
      mem: 1,
      maxmem: 2,
      netin: 0,
      netout: 0,
    };

    const points = presentContainerMetrics([
      { time: 60, ...measured },
      { time: 120 },
      { time: 180, ...measured },
    ]);

    expect(points.map((p) => p.time)).toEqual([60_000, 180_000]);
  });

  it('retire un point incomplet plutôt que de le tracer à 0', () => {
    expect(
      presentContainerMetrics([{ time: 60, cpu: 0.2, mem: 1, maxmem: 2 }]),
    ).toEqual([]);
  });

  it('garde un vrai 0 : un conteneur au repos n’est pas un point vide', () => {
    expect(
      presentContainerMetrics([
        { time: 60, cpu: 0, mem: 0, maxmem: 2, netin: 0, netout: 0 },
      ]),
    ).toHaveLength(1);
  });
});

describe('presentNodeMetrics', () => {
  it('lit la mémoire du nœud dans memused / memtotal', () => {
    expect(
      presentNodeMetrics([
        {
          time: 60,
          cpu: 0.125,
          memused: 4_000,
          memtotal: 16_000,
          netin: 10,
          netout: 20,
        },
        { time: 120 },
      ]),
    ).toEqual([
      {
        time: 60_000,
        cpuPercent: 12.5,
        memory: { usedBytes: 4_000, totalBytes: 16_000 },
        netInBytesPerSecond: 10,
        netOutBytesPerSecond: 20,
      },
    ]);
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

describe('toPveConfigUpdate', () => {
  it('renomme les champs au format Proxmox', () => {
    expect(
      toPveConfigUpdate({
        cores: 2,
        memoryMb: 1024,
        swapMb: 256,
        onBoot: true,
        description: 'Serveur multimédia',
      }),
    ).toEqual({
      cores: 2,
      memory: 1024,
      swap: 256,
      onboot: 1,
      description: 'Serveur multimédia',
    });
  });

  it('n’envoie que les champs présents', () => {
    expect(toPveConfigUpdate({ memoryMb: 2048 })).toEqual({ memory: 2048 });
  });

  it('garde un démarrage auto désactivé et un swap à 0, qui sont de vraies valeurs', () => {
    expect(toPveConfigUpdate({ onBoot: false, swapMb: 0 })).toEqual({
      onboot: 0,
      swap: 0,
    });
  });

  it('retire de la config les options remises à null', () => {
    expect(toPveConfigUpdate({ cores: null, description: null })).toEqual({
      delete: 'cores,description',
    });
  });
});
