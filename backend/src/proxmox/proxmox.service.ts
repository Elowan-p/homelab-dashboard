import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Agent, fetch } from 'undici';
import type { NodeOverviewDto } from '@homelab/shared';
import type { Env } from '../config/env.js';
import { presentNodeOverview } from './proxmox.presenter.js';
import type {
  PveLxc,
  PveNodeStatus,
  PveResponse,
  PveStorage,
} from './proxmox.types.js';

@Injectable()
export class ProxmoxService {
  private readonly logger = new Logger(ProxmoxService.name);
  private readonly baseUrl: string;
  private readonly node: string;
  private readonly authHeader: string;
  private readonly dispatcher?: Agent;

  constructor(config: ConfigService<Env, true>) {
    this.baseUrl = `${config.get('PROXMOX_URL', { infer: true })}/api2/json`;
    this.node = config.get('PROXMOX_NODE', { infer: true });
    this.authHeader = `PVEAPIToken=${config.get('PROXMOX_TOKEN_ID', { infer: true })}=${config.get('PROXMOX_TOKEN_SECRET', { infer: true })}`;
    if (config.get('PROXMOX_INSECURE_TLS', { infer: true })) {
      this.dispatcher = new Agent({ connect: { rejectUnauthorized: false } });
    }
  }

  async getOverview(): Promise<NodeOverviewDto> {
    const [status, lxcs, storages] = await Promise.all([
      this.get<PveNodeStatus>(`/nodes/${this.node}/status`),
      this.get<PveLxc[]>(`/nodes/${this.node}/lxc`),
      this.get<PveStorage[]>(`/nodes/${this.node}/storage`),
    ]);

    return presentNodeOverview(this.node, status, lxcs, storages);
  }

  private async get<T>(path: string): Promise<T> {
    try {
      const res = await fetch(`${this.baseUrl}${path}`, {
        headers: { Authorization: this.authHeader },
        dispatcher: this.dispatcher,
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} sur ${path}`);
      }
      const body = (await res.json()) as PveResponse<T>;
      return body.data;
    } catch (err) {
      this.logger.error(
        `Appel Proxmox échoué : ${path}`,
        err instanceof Error ? err.stack : err,
      );
      throw new ServiceUnavailableException('Proxmox injoignable');
    }
  }
}
