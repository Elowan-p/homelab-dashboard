import type {
  PveLxc,
  PveLxcConfig,
  PveLxcInterface,
  PveLxcStatus,
} from '../proxmox/proxmox-api.types.js';
import {
  presentContainer,
  presentContainerDetail,
  presentInterfaces,
  presentMountPoints,
  toPveConfigUpdate,
} from './containers.presenter.js';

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

describe('presentContainerDetail', () => {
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
