/**
 * Conversion des réponses Proxmox sur les conteneurs en DTO de `@homelab/shared`,
 * et de la modification demandée par le dashboard au format Proxmox.
 *
 * Fonctions pures, sans appel réseau, testées dans `containers.presenter.spec.ts`.
 *
 * @packageDocumentation
 */
import type {
  ContainerConfigDto,
  ContainerDetailDto,
  ContainerSummaryDto,
  MountPointDto,
  NetworkInterfaceDto,
  UpdateContainerConfigDto,
} from '@homelab/shared';
import type {
  PveLxc,
  PveLxcConfig,
  PveLxcConfigUpdate,
  PveLxcInterface,
  PveLxcStatus,
} from '../proxmox/proxmox-api.types.js';
import {
  parsePropertyString,
  parseSize,
  toPercent,
} from '../proxmox/property-string.js';

/** Résumé d'un conteneur. Un conteneur sans nom s'appelle « CT <vmid> ». */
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

/**
 * Détail complet d'un conteneur.
 *
 * @param interfaces - Interfaces relevées, `null` si le conteneur est arrêté
 * ou si Proxmox n'a pas pu les lire.
 */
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

/** Numéro d'une clé indexée (`mp2` → 2), -1 pour `rootfs`, pour trier dans l'ordre. */
const keyIndex = (key: string) => Number(/\d+$/.exec(key)?.[0] ?? -1);

/** Entrées de la configuration dont la clé correspond au motif, triées par numéro. */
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

/** Points de montage du conteneur : `rootfs` d'abord, puis `mp0`, `mp1`… */
export function presentMountPoints(config: PveLxcConfig): MountPointDto[] {
  return stringEntries(config, /^(rootfs|mp\d+)$/).map(([key, raw]) =>
    presentMountPoint(key, raw),
  );
}

/** Adresse IPv6 link-local (`fe80::/10`), inutile à afficher. */
const isLinkLocal = (cidr: string) => /^fe80:/i.test(cidr);

/** Adresses réelles d'une interface, sans doublons ni link-local. */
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

/**
 * Interfaces réseau : la configuration (`net0`, `net1`…) complétée par les
 * adresses relevées dans le conteneur démarré.
 *
 * @param config - Configuration du conteneur.
 * @param live - Interfaces relevées, vide si le conteneur est arrêté.
 */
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

/** Options LXC activées : `nesting=1,keyctl=0` → `['nesting']`. */
function presentFeatures(raw: string | undefined): string[] {
  if (!raw) return [];
  return Object.entries(parsePropertyString(raw))
    .filter(([, value]) => value !== '0')
    .map(([key, value]) => (value === '1' ? key : `${key}=${value}`));
}

/** Valeurs appliquées par Proxmox quand la configuration ne les précise pas. */
const DEFAULT_MEMORY_MB = 512;
const DEFAULT_SWAP_MB = 512;

/** Configuration lisible d'un conteneur, avec les valeurs par défaut de Proxmox. */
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

/**
 * Traduit une modification du dashboard dans le format attendu par Proxmox :
 * renommage des champs, booléens en 0/1, et `null` transformé en suppression
 * de la clé (`delete=cores,description`).
 *
 * @param update - Champs à modifier, déjà validés.
 * @returns Le corps de `PUT /nodes/{node}/lxc/{vmid}/config`.
 */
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
