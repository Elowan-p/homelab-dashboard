import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Agent, fetch } from 'undici';
import {
  allowedActions,
  type ContainerAction,
  type ContainerActionResultDto,
  type ContainerDetailDto,
  type MetricPointDto,
  type MetricsTimeframe,
  type NodeOverviewDto,
  type PhysicalDiskDto,
  type StorageDetailDto,
  type TaskStatusDto,
  type UpdateContainerConfigDto,
} from '@homelab/shared';
import type { Env } from '../config/env.js';
import {
  presentContainerDetail,
  presentContainerMetrics,
  presentDisks,
  presentNodeMetrics,
  presentNodeOverview,
  presentStorageDetails,
  presentTaskStatus,
  toPveConfigUpdate,
  upidNode,
} from './proxmox.presenter.js';
import type {
  PveDisk,
  PveLxc,
  PveLxcConfig,
  PveLxcInterface,
  PveLxcRrdPoint,
  PveLxcStatus,
  PveNodeRrdPoint,
  PveNodeStatus,
  PveNodeStorage,
  PveResponse,
  PveStorage,
  PveStorageConfig,
  PveTaskStatus,
} from './proxmox.types.js';

// Moyennes par intervalle (cf=AVERAGE) : Proxmox renvoie environ 70 points quelle que soit la période
const rrdQuery = (timeframe: MetricsTimeframe) =>
  new URLSearchParams({ timeframe, cf: 'AVERAGE' }).toString();

type PveParams = Record<string, string | number | undefined>;

const toFormEntries = (params: PveParams) =>
  Object.entries(params)
    .filter(
      (entry): entry is [string, string | number] => entry[1] !== undefined,
    )
    .map(([key, value]) => [key, String(value)]);

@Injectable()
export class ProxmoxService {
  private readonly logger = new Logger(ProxmoxService.name);
  private readonly baseUrl: string;
  private readonly node: string;
  private readonly authHeader: string;
  private readonly protectedVmids: ReadonlySet<number>;
  private readonly dispatcher?: Agent;

  constructor(config: ConfigService<Env, true>) {
    this.baseUrl = `${config.get('PROXMOX_URL', { infer: true })}/api2/json`;
    this.node = config.get('PROXMOX_NODE', { infer: true });
    this.authHeader = `PVEAPIToken=${config.get('PROXMOX_TOKEN_ID', { infer: true })}=${config.get('PROXMOX_TOKEN_SECRET', { infer: true })}`;
    this.protectedVmids = new Set(
      config.get('PROTECTED_VMIDS', { infer: true }),
    );
    if (config.get('PROXMOX_INSECURE_TLS', { infer: true })) {
      this.dispatcher = new Agent({ connect: { rejectUnauthorized: false } });
    }
  }

  async getOverview(): Promise<NodeOverviewDto> {
    const [status, lxcs, storages] = await Promise.all([
      this.request<PveNodeStatus>(`/nodes/${this.node}/status`),
      this.request<PveLxc[]>(`/nodes/${this.node}/lxc`),
      this.request<PveStorage[]>(`/nodes/${this.node}/storage`),
    ]);

    return presentNodeOverview(this.node, status, lxcs, storages);
  }

  // Proxmox interroge smartctl sur chaque disque : la réponse peut prendre quelques secondes
  async getDisks(): Promise<PhysicalDiskDto[]> {
    const disks = await this.request<PveDisk[]>(
      `/nodes/${this.node}/disks/list`,
    );
    return presentDisks(disks);
  }

  // L'état (actif, occupation) vient du nœud ; le chemin et les options, de la configuration des stockages
  async getStorages(): Promise<StorageDetailDto[]> {
    const [storages, configs] = await Promise.all([
      this.request<PveNodeStorage[]>(`/nodes/${this.node}/storage`),
      this.request<PveStorageConfig[]>('/storage'),
    ]);
    return presentStorageDetails(storages, configs);
  }

  async getContainer(id: number): Promise<ContainerDetailDto> {
    const base = `/nodes/${this.node}/lxc`;
    const summary = await this.findContainer(id);

    const [status, config, interfaces] = await Promise.all([
      this.request<PveLxcStatus>(`${base}/${id}/status/current`),
      this.request<PveLxcConfig>(`${base}/${id}/config`),
      // Les interfaces ne se lisent que sur un conteneur en marche ; leur échec ne bloque pas la fiche
      summary.status === 'running'
        ? this.request<PveLxcInterface[]>(`${base}/${id}/interfaces`).catch(
            () => null,
          )
        : Promise.resolve(null),
    ]);

    return presentContainerDetail(status, config, interfaces);
  }

  async getContainerMetrics(
    id: number,
    timeframe: MetricsTimeframe,
  ): Promise<MetricPointDto[]> {
    await this.findContainer(id);
    const points = await this.request<PveLxcRrdPoint[]>(
      `/nodes/${this.node}/lxc/${id}/rrddata?${rrdQuery(timeframe)}`,
    );
    return presentContainerMetrics(points);
  }

  async getNodeMetrics(timeframe: MetricsTimeframe): Promise<MetricPointDto[]> {
    const points = await this.request<PveNodeRrdPoint[]>(
      `/nodes/${this.node}/rrddata?${rrdQuery(timeframe)}`,
    );
    return presentNodeMetrics(points);
  }

  // Lance l'action et rend la main tout de suite : Proxmox l'exécute en tâche de fond, suivie par getTask
  async runAction(
    id: number,
    action: ContainerAction,
  ): Promise<ContainerActionResultDto> {
    this.assertNotProtected(id);

    const summary = await this.findContainer(id);
    const running = summary.status === 'running';
    if (!allowedActions(running).includes(action)) {
      throw new ConflictException(
        `Action « ${action} » impossible : le conteneur ${id} est déjà ${running ? 'démarré' : 'arrêté'}`,
      );
    }

    const taskId = await this.request<string>(
      `/nodes/${this.node}/lxc/${id}/status/${action}`,
      'POST',
    );
    this.logger.log(
      `Action ${action} sur le conteneur ${id} : tâche ${taskId}`,
    );
    return { taskId };
  }

  // Proxmox applique la config tout de suite (cœurs, mémoire et swap même sur un conteneur en marche) et ne renvoie rien
  async updateConfig(
    id: number,
    update: UpdateContainerConfigDto,
  ): Promise<void> {
    this.assertNotProtected(id);
    await this.findContainer(id);

    await this.request<null>(
      `/nodes/${this.node}/lxc/${id}/config`,
      'PUT',
      toPveConfigUpdate(update),
    );
    this.logger.log(
      `Configuration du conteneur ${id} modifiée : ${Object.keys(update).join(', ')}`,
    );
  }

  async getTask(taskId: string): Promise<TaskStatusDto> {
    // L'UPID est renvoyé tel quel à Proxmox : on refuse tout ce qui n'est pas une tâche de ce nœud
    if (upidNode(taskId) !== this.node) {
      throw new BadRequestException(
        `Identifiant de tâche invalide pour le nœud ${this.node}`,
      );
    }
    const task = await this.request<PveTaskStatus>(
      `/nodes/${this.node}/tasks/${encodeURIComponent(taskId)}/status`,
    );
    return presentTaskStatus(task);
  }

  // Vérifié avant tout appel à Proxmox : le dashboard ne doit pas pouvoir couper ni modifier son propre conteneur
  private assertNotProtected(id: number): void {
    if (this.protectedVmids.has(id)) {
      throw new ForbiddenException(
        `Le conteneur ${id} est protégé : le dashboard n'agit pas dessus`,
      );
    }
  }

  // Proxmox répond 500 (et non 404) pour un vmid inconnu : on vérifie d'abord la liste des conteneurs du nœud
  private async findContainer(id: number): Promise<PveLxc> {
    const lxcs = await this.request<PveLxc[]>(`/nodes/${this.node}/lxc`);
    const summary = lxcs.find((lxc) => Number(lxc.vmid) === id);
    if (!summary) {
      throw new NotFoundException(
        `Conteneur ${id} introuvable sur le nœud ${this.node}`,
      );
    }
    return summary;
  }

  private async request<T>(
    path: string,
    method: 'GET' | 'POST' | 'PUT' = 'GET',
    params?: PveParams,
  ): Promise<T> {
    let res;
    try {
      res = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: { Authorization: this.authHeader },
        // Proxmox lit ses paramètres en x-www-form-urlencoded, type que fetch pose pour un URLSearchParams
        ...(params && { body: new URLSearchParams(toFormEntries(params)) }),
        dispatcher: this.dispatcher,
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const body = (await res.json()) as PveResponse<T>;
        return body.data;
      }
    } catch (err) {
      this.logger.error(
        `Appel Proxmox échoué : ${method} ${path}`,
        err instanceof Error ? err.stack : err,
      );
      throw new ServiceUnavailableException('Proxmox injoignable');
    }

    // Proxmox donne la raison dans la ligne de statut, ex. « Permission check failed (/vms/105, VM.PowerMgmt) »
    const reason = res.statusText ? ` (${res.statusText})` : '';
    this.logger.error(
      `Proxmox a répondu ${res.status}${reason} : ${method} ${path}`,
    );
    if (res.status === 403) {
      throw new ForbiddenException(
        `Proxmox refuse : le jeton du dashboard n'a pas les droits nécessaires${reason}`,
      );
    }
    throw new ServiceUnavailableException(
      `Proxmox a répondu en erreur (HTTP ${res.status})${reason}`,
    );
  }
}
