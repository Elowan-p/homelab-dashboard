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

export interface PveLxcStatus extends PveLxc {
  cpus?: number;
  swap?: number;
  maxswap?: number;
  disk?: number;
  maxdisk?: number;
  netin?: number;
  netout?: number;
}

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

export type PveLxcConfigUpdate = {
  cores?: number;
  memory?: number;
  swap?: number;
  onboot?: 0 | 1;
  description?: string;
  delete?: string;
};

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

export interface PveTaskStatus {
  upid: string;
  type?: string;
  id?: string;
  status: 'running' | 'stopped';
  exitstatus?: string;
}

interface PveRrdPoint {
  time: number;
  cpu?: number;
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

export interface PveNodeStorage extends PveStorage {
  content?: string;
}

export interface PveStorageConfig {
  storage: string;
  type: string;
  path?: string;
  mountpoint?: string;
  is_mountpoint?: string | number;
  content?: string;
  disable?: 0 | 1;
}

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
