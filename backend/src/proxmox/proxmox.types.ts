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
