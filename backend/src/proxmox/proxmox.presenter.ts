import type {
  ContainerConfigDto,
  ContainerDetailDto,
  ContainerSummaryDto,
  DiskHealth,
  DiskKind,
  MetricPointDto,
  MountPointDto,
  NetworkInterfaceDto,
  NodeOverviewDto,
  PhysicalDiskDto,
  StorageDetailDto,
  StorageSummaryDto,
  TaskStatusDto,
  UpdateContainerConfigDto,
} from '@homelab/shared';
import type {
  PveDisk,
  PveLxc,
  PveLxcConfig,
  PveLxcConfigUpdate,
  PveLxcInterface,
  PveLxcRrdPoint,
  PveLxcStatus,
  PveNodeRrdPoint,
  PveNodeStatus,
  PveNodeStorage,
  PveStorage,
  PveStorageConfig,
  PveTaskStatus,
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

// Valeurs que Proxmox applique quand la config ne précise pas la mémoire ou le swap
const DEFAULT_MEMORY_MB = 512;
const DEFAULT_SWAP_MB = 512;

export function presentContainerConfig(
  config: PveLxcConfig,
): ContainerConfigDto {
  return {
    hostname: config.hostname ?? null,
    osType: config.ostype ?? null,
    arch: config.arch ?? null,
    cores: config.cores !== undefined ? Number(config.cores) : null,
    memoryMb: Number(config.memory ?? DEFAULT_MEMORY_MB),
    swapMb: Number(config.swap ?? DEFAULT_SWAP_MB),
    unprivileged: Number(config.unprivileged) === 1,
    onBoot: Number(config.onboot) === 1,
    features: presentFeatures(config.features),
    tags: (config.tags ?? '').split(/[;,\s]+/).filter(Boolean),
    nameserver: config.nameserver ?? null,
    searchDomain: config.searchdomain ?? null,
    description: config.description?.trim() || null,
  };
}

// Presenter inverse : DTO du dashboard vers le format attendu par Proxmox.
// Un null (tous les cœurs, notes effacées) devient une option retirée de la config.
export function toPveConfigUpdate(
  update: UpdateContainerConfigDto,
): PveLxcConfigUpdate {
  const pve: PveLxcConfigUpdate = {};
  const removed: string[] = [];

  if (update.cores === null) removed.push('cores');
  else if (update.cores !== undefined) pve.cores = update.cores;

  if (update.memoryMb !== undefined) pve.memory = update.memoryMb;
  if (update.swapMb !== undefined) pve.swap = update.swapMb;
  if (update.onBoot !== undefined) pve.onboot = update.onBoot ? 1 : 0;

  if (update.description === null) removed.push('description');
  else if (update.description !== undefined)
    pve.description = update.description;

  if (removed.length > 0) pve.delete = removed.join(',');
  return pve;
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

// smartctl répond « PASSED » pour un disque ATA et « OK » pour un disque SCSI
const HEALTHY = new Set(['PASSED', 'OK']);

// Absent ou « UNKNOWN » : pas de verdict SMART, cas courant des disques USB. Tout autre verdict (FAILED…) alerte.
export function presentDiskHealth(raw: string | undefined): DiskHealth {
  const health = raw?.trim().toUpperCase() ?? '';
  if (HEALTHY.has(health)) return 'ok';
  if (health === '' || health === 'UNKNOWN') return 'unknown';
  return 'warning';
}

function presentDiskKind(raw: string | undefined): DiskKind {
  switch (raw) {
    case 'ssd':
    case 'nvme':
      return 'ssd';
    case 'hdd':
    case 'usb':
      return raw;
    default:
      return 'unknown';
  }
}

// Proxmox donne la durée de vie restante (100 = neuf) ; on affiche l'usure, son complément
function presentWear(raw: number | string | undefined): number | null {
  if (raw === undefined || raw === '') return null;
  const remaining = Number(raw);
  if (!Number.isFinite(remaining)) return null;
  return Math.min(Math.max(100 - remaining, 0), 100);
}

const presentText = (raw: string | undefined) => raw?.trim() || null;

export function presentDisk(disk: PveDisk): PhysicalDiskDto {
  return {
    devPath: disk.devpath,
    model: presentText(disk.model) ?? presentText(disk.vendor),
    serial: presentText(disk.serial),
    sizeBytes: disk.size,
    kind: presentDiskKind(disk.type),
    health: presentDiskHealth(disk.health),
    wearPercent: presentWear(disk.wearout),
    usedBy: presentText(disk.used),
  };
}

export const presentDisks = (disks: PveDisk[]): PhysicalDiskDto[] =>
  disks
    .map(presentDisk)
    .sort((a, b) =>
      a.devPath.localeCompare(b.devPath, 'en', { numeric: true }),
    );

const splitList = (raw: string | undefined) =>
  (raw ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

const DISABLED_VALUES = new Set(['0', 'no', 'off', 'false']);

// L'option vaut « yes »/« 1 », ou directement le chemin à vérifier ; « no »/« 0 » la désactive
function presentIsMountpoint(raw: string | number | undefined): boolean {
  if (raw === undefined) return false;
  const value = String(raw).trim().toLowerCase();
  return value !== '' && !DISABLED_VALUES.has(value);
}

// État du nœud complété par la configuration ; un stockage sans configuration lisible garde ses champs à vide
export function presentStorageDetail(
  storage: PveNodeStorage,
  config: PveStorageConfig | undefined,
): StorageDetailDto {
  return {
    ...presentStorage(storage),
    enabled: storage.enabled !== 0,
    path: config?.path ?? config?.mountpoint ?? null,
    isMountpoint: presentIsMountpoint(config?.is_mountpoint),
    content: splitList(storage.content ?? config?.content),
  };
}

export function presentStorageDetails(
  storages: PveNodeStorage[],
  configs: PveStorageConfig[],
): StorageDetailDto[] {
  const byName = new Map(configs.map((c) => [c.storage, c]));
  return storages.map((s) => presentStorageDetail(s, byName.get(s.storage)));
}

// UPID:{nœud}:{pid}:{pstart}:{début}:{type}:{id}:{utilisateur}: — ex. UPID:pve:0001A2B3:0C4D5E6F:6763F0A1:vzstart:105:dash@pve!ops:
const UPID_PATTERN =
  /^UPID:([A-Za-z0-9.-]+):[0-9A-F]{8,}:[0-9A-F]{8,}:[0-9A-F]{8,}:[\w-]+:[^:/\s]*:[^:/\s]+:$/;

// Nœud qui a lancé la tâche, ou null si la chaîne n'est pas un UPID
export function upidNode(upid: string): string | null {
  return UPID_PATTERN.exec(upid)?.[1] ?? null;
}

// Une tâche réussie se termine par « OK », ou « WARNINGS: n » si elle a abouti avec des avertissements
export function presentTaskStatus(task: PveTaskStatus): TaskStatusDto {
  if (task.status === 'running') {
    return { taskId: task.upid, state: 'running', error: null };
  }
  const exit = task.exitstatus ?? '';
  const ok = exit === 'OK' || exit.startsWith('WARNINGS');
  return {
    taskId: task.upid,
    state: ok ? 'ok' : 'error',
    error: ok ? null : exit || 'La tâche a échoué sans message',
  };
}

// Ligne d'historique commune au conteneur et au nœud, une fois leurs noms de champs alignés
interface RrdSample {
  time: number;
  cpu?: number;
  memUsed?: number;
  memTotal?: number;
  netIn?: number;
  netOut?: number;
}

const isMeasured = (value: number | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value);

// Un point sans mesure (ou incomplet) est retiré : le tracer à 0 dessinerait une chute qui n'a pas eu lieu
function presentMetricPoint(sample: RrdSample): MetricPointDto | null {
  const { cpu, memUsed, memTotal, netIn, netOut } = sample;
  if (
    !isMeasured(cpu) ||
    !isMeasured(memUsed) ||
    !isMeasured(memTotal) ||
    !isMeasured(netIn) ||
    !isMeasured(netOut)
  ) {
    return null;
  }
  return {
    time: sample.time * 1000,
    cpuPercent: toPercent(cpu),
    // Proxmox donne des moyennes sur l'intervalle : on arrondit à l'octet
    memory: {
      usedBytes: Math.round(memUsed),
      totalBytes: Math.round(memTotal),
    },
    netInBytesPerSecond: Math.round(netIn),
    netOutBytesPerSecond: Math.round(netOut),
  };
}

const presentMetrics = (samples: RrdSample[]): MetricPointDto[] =>
  samples
    .map(presentMetricPoint)
    .filter((point): point is MetricPointDto => point !== null);

export function presentContainerMetrics(
  points: PveLxcRrdPoint[],
): MetricPointDto[] {
  return presentMetrics(
    points.map((p) => ({
      time: p.time,
      cpu: p.cpu,
      memUsed: p.mem,
      memTotal: p.maxmem,
      netIn: p.netin,
      netOut: p.netout,
    })),
  );
}

export function presentNodeMetrics(
  points: PveNodeRrdPoint[],
): MetricPointDto[] {
  return presentMetrics(
    points.map((p) => ({
      time: p.time,
      cpu: p.cpu,
      memUsed: p.memused,
      memTotal: p.memtotal,
      netIn: p.netin,
      netOut: p.netout,
    })),
  );
}
