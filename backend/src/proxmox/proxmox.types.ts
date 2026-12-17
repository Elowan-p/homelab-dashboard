export interface PveResponse<T> {
  data: T;
}

export interface PveNodeStatus {
  cpu: number;
  memory: { used: number; total: number };
  uptime: number;
}

export interface PveLxc {
  vmid: number | string;
  name?: string;
  status: 'running' | 'stopped';
  cpu?: number;
  mem?: number;
  maxmem?: number;
  uptime?: number;
}

export interface PveStorage {
  storage: string;
  type: string;
  active: 0 | 1;
  enabled?: 0 | 1;
  used?: number;
  total?: number;
}

// GET /nodes/{node}/lxc/{vmid}/status/current
export interface PveLxcStatus extends PveLxc {
  cpus?: number;
  swap?: number;
  maxswap?: number;
  disk?: number;
  maxdisk?: number;
  netin?: number;
  netout?: number;
}

// GET /nodes/{node}/lxc/{vmid}/config
// Les disques (rootfs, mpN) et interfaces (netN) sont des chaînes « clé=valeur,clé=valeur »
export interface PveLxcConfig {
  hostname?: string;
  ostype?: string;
  arch?: string;
  cores?: number;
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

// GET /nodes/{node}/lxc/{vmid}/interfaces (conteneur en marche uniquement)
export interface PveLxcInterface {
  name: string;
  hwaddr?: string;
  inet?: string;
  inet6?: string;
  // Versions récentes de Proxmox : toutes les adresses, pas seulement la première de chaque famille
  'ip-addresses'?: {
    'ip-address': string;
    'ip-address-type': string;
    prefix?: number;
  }[];
}

// GET /nodes/{node}/tasks/{upid}/status
export interface PveTaskStatus {
  upid: string;
  type?: string;
  id?: string;
  status: 'running' | 'stopped';
  // Présent une fois la tâche terminée : « OK », « WARNINGS: n » ou le message d'erreur
  exitstatus?: string;
}

// GET /nodes/{node}/lxc/{vmid}/rrddata et /nodes/{node}/rrddata, une ligne par intervalle.
// Une ligne sans mesure (conteneur arrêté, nœud éteint) ne contient que « time » : les autres champs sont absents.
interface PveRrdPoint {
  // Secondes depuis l'epoch
  time: number;
  // Fraction entre 0 et 1 (des cœurs alloués pour un conteneur, de tout le nœud sinon)
  cpu?: number;
  // Octets par seconde, moyennés sur l'intervalle
  netin?: number;
  netout?: number;
}

export interface PveLxcRrdPoint extends PveRrdPoint {
  mem?: number;
  maxmem?: number;
}

export interface PveNodeRrdPoint extends PveRrdPoint {
  memused?: number;
  memtotal?: number;
}
