/**
 * Types bruts de l'API Proxmox VE (`/api2/json`), avant conversion en DTO par
 * les `*.presenter.ts` des modules. Seuls les champs lus par le dashboard sont déclarés.
 *
 * @see https://pve.proxmox.com/pve-docs/api-viewer/
 * @packageDocumentation
 */

import { isRecord } from '@homelab/shared';

/**
 * Enveloppe de toutes les réponses de l'API Proxmox.
 *
 * @typeParam T - Type de la donnée renvoyée.
 */
export interface PveResponse<T> {
  data: T;
}

/**
 * Vérifie qu'un corps JSON a bien l'enveloppe `{ data }` de Proxmox (ce n'est
 * pas le cas, par exemple, d'une page d'erreur d'un reverse proxy).
 *
 * @param body - Corps JSON de provenance inconnue.
 * @returns `true` si `body` est un objet qui contient `data`.
 */
export function isPveResponse(body: unknown): body is PveResponse<unknown> {
  return isRecord(body) && 'data' in body;
}

/** `GET /nodes/{node}/status` : charge du nœud. `cpu` est une fraction de 0 à 1. */
export interface PveNodeStatus {
  cpu: number;
  memory: { used: number; total: number };
  uptime: number;
}

/** Entrée de `GET /nodes/{node}/lxc`. `vmid` arrive parfois en chaîne. */
export interface PveLxc {
  vmid: number | string;
  name?: string;
  status: 'running' | 'stopped';
  cpu?: number;
  mem?: number;
  maxmem?: number;
  uptime?: number;
}

/** Entrée de `GET /nodes/{node}/storage`. Les booléens Proxmox valent 0 ou 1. */
export interface PveStorage {
  storage: string;
  type: string;
  active: 0 | 1;
  enabled?: 0 | 1;
  used?: number;
  total?: number;
}

/** `GET /nodes/{node}/lxc/{vmid}/status/current` : état détaillé d'un conteneur. */
export interface PveLxcStatus extends PveLxc {
  cpus?: number;
  swap?: number;
  maxswap?: number;
  disk?: number;
  maxdisk?: number;
  netin?: number;
  netout?: number;
}

/**
 * `GET /nodes/{node}/lxc/{vmid}/config`. Les clés numérotées (`mp0`, `net0`…)
 * passent par la signature d'index ; leurs valeurs sont des « property strings »
 * comme `name=eth0,bridge=vmbr0`.
 */
export interface PveLxcConfig {
  hostname?: string;
  ostype?: string;
  arch?: string;
  cores?: number;
  memory?: number;
  swap?: number;
  unprivileged?: 0 | 1;
  onboot?: 0 | 1;
  features?: string;
  tags?: string;
  nameserver?: string;
  searchdomain?: string;
  description?: string;
  rootfs?: string;
  [key: string]: string | number | undefined;
}

/**
 * Corps de `PUT /nodes/{node}/lxc/{vmid}/config`. `delete` liste, séparées par
 * des virgules, les clés à supprimer.
 */
export type PveLxcConfigUpdate = {
  cores?: number;
  memory?: number;
  swap?: number;
  onboot?: 0 | 1;
  description?: string;
  delete?: string;
};

/** Entrée de `GET /nodes/{node}/lxc/{vmid}/interfaces` (conteneur démarré seulement). */
export interface PveLxcInterface {
  name: string;
  hwaddr?: string;
  inet?: string;
  inet6?: string;
  'ip-addresses'?: {
    'ip-address': string;
    'ip-address-type': string;
    prefix?: number;
  }[];
}

/** `GET /nodes/{node}/tasks/{upid}/status`. `exitstatus` vaut `OK` en cas de succès. */
export interface PveTaskStatus {
  upid: string;
  type?: string;
  id?: string;
  status: 'running' | 'stopped';
  exitstatus?: string;
}

/** Point commun aux historiques RRD (`rrddata`). `time` est en secondes. */
interface PveRrdPoint {
  time: number;
  cpu?: number;
  netin?: number;
  netout?: number;
}

/** Point de `GET /nodes/{node}/lxc/{vmid}/rrddata`. */
export interface PveLxcRrdPoint extends PveRrdPoint {
  mem?: number;
  maxmem?: number;
}

/** Point de `GET /nodes/{node}/rrddata`. */
export interface PveNodeRrdPoint extends PveRrdPoint {
  memused?: number;
  memtotal?: number;
}

/** Stockage vu par le nœud, avec les types de contenu admis. */
export interface PveNodeStorage extends PveStorage {
  content?: string;
}

/** Entrée de `GET /storage` : configuration d'un stockage au niveau du datacenter. */
export interface PveStorageConfig {
  storage: string;
  type: string;
  path?: string;
  mountpoint?: string;
  is_mountpoint?: string | number;
  content?: string;
  disable?: 0 | 1;
}

/** Entrée de `GET /nodes/{node}/disks/list` : disque physique et résultat SMART. */
export interface PveDisk {
  devpath: string;
  model?: string;
  serial?: string;
  vendor?: string;
  size: number;
  type?: string;
  health?: string;
  wearout?: number | string;
  used?: string;
}
