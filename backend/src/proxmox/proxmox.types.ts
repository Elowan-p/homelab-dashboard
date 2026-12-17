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
  // Mio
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

// PUT /nodes/{node}/lxc/{vmid}/config : seuls les champs envoyés changent.
// Une option se retire en citant son nom dans `delete` (liste séparée par des virgules), pas en l'envoyant vide.
// Alias plutôt qu'interface : assignable au Record de paramètres que prend la requête
export type PveLxcConfigUpdate = {
  cores?: number;
  memory?: number;
  swap?: number;
  onboot?: 0 | 1;
  description?: string;
  delete?: string;
};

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

// GET /nodes/{node}/storage : chaque stockage vu depuis le nœud, avec son état
export interface PveNodeStorage extends PveStorage {
  // Liste séparée par des virgules, ex. « rootdir,images »
  content?: string;
}

// GET /storage : la configuration des stockages (storage.cfg), commune au cluster
export interface PveStorageConfig {
  storage: string;
  type: string;
  path?: string;
  // Point de montage d'un pool ZFS
  mountpoint?: string;
  // « yes », « 1 », ou directement le chemin à vérifier ; absent si l'option n'est pas posée
  is_mountpoint?: string | number;
  content?: string;
  disable?: 0 | 1;
}

// GET /nodes/{node}/disks/list
export interface PveDisk {
  devpath: string;
  model?: string;
  serial?: string;
  vendor?: string;
  // Octets
  size: number;
  // « ssd », « hdd », « nvme », « usb » ou « unknown »
  type?: string;
  // Verdict de smartctl : « PASSED » (ATA), « OK » (SCSI), « UNKNOWN », « FAILED »…
  health?: string;
  // Durée de vie restante en % (100 = neuf), ou « N/A »
  wearout?: number | string;
  used?: string;
}
