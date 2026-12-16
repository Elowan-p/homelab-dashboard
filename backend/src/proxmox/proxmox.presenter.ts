import type {
  ContainerConfigDto,
  ContainerDetailDto,
  ContainerSummaryDto,
  MountPointDto,
  NetworkInterfaceDto,
  NodeOverviewDto,
  StorageSummaryDto,
} from '@homelab/shared';
import type {
  PveLxc,
  PveLxcConfig,
  PveLxcInterface,
  PveLxcStatus,
  PveNodeStatus,
  PveStorage,
} from './proxmox.types.js';

const toPercent = (fraction = 0) => Math.round(fraction * 1000) / 10;

export function presentContainer(lxc: PveLxc): ContainerSummaryDto {
  return {
    id: Number(lxc.vmid),
    name: lxc.name ?? `CT ${lxc.vmid}`,
    running: lxc.status === 'running',
    cpuPercent: toPercent(lxc.cpu),
    memory: { usedBytes: lxc.mem ?? 0, totalBytes: lxc.maxmem ?? 0 },
    uptimeSeconds: lxc.uptime ?? 0,
  };
}

export function presentStorage(s: PveStorage): StorageSummaryDto {
  return {
    name: s.storage,
    type: s.type,
    active: s.active === 1,
    usage:
      s.used !== undefined && s.total !== undefined
        ? { usedBytes: s.used, totalBytes: s.total }
        : null,
  };
}

export function presentNodeOverview(
  node: string,
  status: PveNodeStatus,
  lxcs: PveLxc[],
  storages: PveStorage[],
): NodeOverviewDto {
  return {
    name: node,
    cpuPercent: toPercent(status.cpu),
    memory: { usedBytes: status.memory.used, totalBytes: status.memory.total },
    uptimeSeconds: status.uptime,
    containers: lxcs.map(presentContainer).sort((a, b) => a.id - b.id),
    storages: storages.map(presentStorage),
  };
}

/**
 * Découpe une chaîne de config Proxmox « a,b=1,c=2 » en objet.
 * Une valeur sans « clé= » (seulement possible en tête) va dans `defaultKey`, ex. le volume de « mp0: /mnt/x,mp=/x ».
 */
export function parsePropertyString(
  raw: string,
  defaultKey?: string,
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const part of raw.split(',')) {
    if (part === '') continue;
    const eq = part.indexOf('=');
    if (eq === -1) {
      if (defaultKey) result[defaultKey] = part;
    } else {
      result[part.slice(0, eq)] = part.slice(eq + 1);
    }
  }
  return result;
}

const SIZE_UNITS = ['', 'K', 'M', 'G', 'T'];

// Taille Proxmox (« 8G », « 512M », « 1.5T », ou un nombre d'octets) en octets
export function parseSize(raw: string): number | null {
  const match = /^(\d+(?:\.\d+)?)([KMGT])?$/i.exec(raw.trim());
  if (!match) return null;
  const exp = SIZE_UNITS.indexOf((match[2] ?? '').toUpperCase());
  return Math.round(Number(match[1]) * 1024 ** exp);
}

// Index numérique d'une clé « mp3 » / « net1 », pour trier mp10 après mp2
const keyIndex = (key: string) => Number(/\d+$/.exec(key)?.[0] ?? -1);

const stringEntries = (config: PveLxcConfig, pattern: RegExp) =>
  Object.entries(config)
    .filter(
      (entry): entry is [string, string] =>
        pattern.test(entry[0]) && typeof entry[1] === 'string',
    )
    .sort(([a], [b]) => keyIndex(a) - keyIndex(b));

function presentMountPoint(key: string, raw: string): MountPointDto {
  const opts = parsePropertyString(raw, 'volume');
  const source = opts.volume ?? '';
  // Bind mount : dossier ou périphérique de l'hôte, désigné par un chemin absolu
  const isHostPath = source.startsWith('/');
  const colon = source.indexOf(':');
  return {
    key,
    source,
    storage: !isHostPath && colon > 0 ? source.slice(0, colon) : null,
    path: key === 'rootfs' ? '/' : (opts.mp ?? ''),
    readOnly: opts.ro === '1',
    sizeBytes: opts.size !== undefined ? parseSize(opts.size) : null,
  };
}

// rootfs d'abord (index -1), puis mp0, mp1…
export function presentMountPoints(config: PveLxcConfig): MountPointDto[] {
  return stringEntries(config, /^(rootfs|mp\d+)$/).map(([key, raw]) =>
    presentMountPoint(key, raw),
  );
}

const isLinkLocal = (cidr: string) => /^fe80:/i.test(cidr);

function liveAddresses(live: PveLxcInterface | undefined): string[] {
  if (!live) return [];
  const all =
    live['ip-addresses']?.map((a) =>
      a.prefix !== undefined
        ? `${a['ip-address']}/${a.prefix}`
        : a['ip-address'],
    ) ?? [live.inet, live.inet6].filter((a): a is string => !!a);
  return [...new Set(all)].filter((a) => !isLinkLocal(a));
}

// Interfaces déclarées dans la config (netN), complétées par les adresses réelles si le conteneur tourne
export function presentInterfaces(
  config: PveLxcConfig,
  live: PveLxcInterface[],
): NetworkInterfaceDto[] {
  return stringEntries(config, /^net\d+$/).map(([key, raw]) => {
    const opts = parsePropertyString(raw);
    const name = opts.name ?? key;
    return {
      name,
      bridge: opts.bridge ?? null,
      macAddress: opts.hwaddr ?? null,
      ipv4Config: opts.ip ?? null,
      ipv6Config: opts.ip6 ?? null,
      gateway: opts.gw ?? opts.gw6 ?? null,
      addresses: liveAddresses(live.find((i) => i.name === name)),
    };
  });
}

function presentFeatures(raw: string | undefined): string[] {
  if (!raw) return [];
  return Object.entries(parsePropertyString(raw))
    .filter(([, value]) => value !== '0')
    .map(([key, value]) => (value === '1' ? key : `${key}=${value}`));
}

export function presentContainerConfig(
  config: PveLxcConfig,
): ContainerConfigDto {
  return {
    hostname: config.hostname ?? null,
    osType: config.ostype ?? null,
    arch: config.arch ?? null,
    cores: config.cores !== undefined ? Number(config.cores) : null,
    unprivileged: Number(config.unprivileged) === 1,
    startOnBoot: Number(config.onboot) === 1,
    features: presentFeatures(config.features),
    tags: (config.tags ?? '').split(/[;,\s]+/).filter(Boolean),
    nameserver: config.nameserver ?? null,
    searchDomain: config.searchdomain ?? null,
    description: config.description?.trim() || null,
  };
}

export function presentContainerDetail(
  status: PveLxcStatus,
  config: PveLxcConfig,
  interfaces: PveLxcInterface[] | null,
): ContainerDetailDto {
  return {
    ...presentContainer(status),
    disk: { usedBytes: status.disk ?? 0, totalBytes: status.maxdisk ?? 0 },
    swap: { usedBytes: status.swap ?? 0, totalBytes: status.maxswap ?? 0 },
    network: { inBytes: status.netin ?? 0, outBytes: status.netout ?? 0 },
    interfaces: presentInterfaces(config, interfaces ?? []),
    mountPoints: presentMountPoints(config),
    config: presentContainerConfig(config),
  };
}
