import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  allowedActions,
  type ContainerAction,
  type ContainerActionResultDto,
  type ContainerDetailDto,
  type MetricPointDto,
  type MetricsTimeframe,
  type UpdateContainerConfigDto,
} from '@homelab/shared';
import type { Env } from '../config/env.js';
import type {
  PveLxc,
  PveLxcConfig,
  PveLxcInterface,
  PveLxcRrdPoint,
  PveLxcStatus,
} from '../proxmox/proxmox-api.types.js';
import { ProxmoxClient } from '../proxmox/proxmox.client.js';
import { presentContainerMetrics, rrdQuery } from '../proxmox/rrd.js';
import {
  presentContainerDetail,
  toPveConfigUpdate,
} from './containers.presenter.js';

/**
 * Lecture et pilotage des conteneurs LXC du nœud.
 *
 * Toute opération sur un conteneur vérifie d'abord qu'il existe sur le nœud
 * (404 sinon), et toute écriture qu'il n'est pas dans `PROTECTED_VMIDS` (403).
 */
@Injectable()
export class ContainersService {
  private readonly logger = new Logger(ContainersService.name);
  private readonly protectedVmids: ReadonlySet<number>;

  constructor(
    private readonly proxmox: ProxmoxClient,
    config: ConfigService<Env, true>,
  ) {
    this.protectedVmids = new Set(
      config.get('PROTECTED_VMIDS', { infer: true }),
    );
  }

  /**
   * Détail d'un conteneur : état, configuration, réseau et points de montage.
   * Les adresses IP réelles ne sont demandées que si le conteneur est démarré ;
   * si cet appel échoue, la page s'affiche quand même, sans les adresses.
   *
   * @param id - VMID du conteneur.
   * @throws `NotFoundException` (404) si le conteneur n'existe pas sur le nœud.
   */
  async getContainer(id: number): Promise<ContainerDetailDto> {
    const summary = await this.findContainer(id);

    const [status, config, interfaces] = await Promise.all([
      this.proxmox.get<PveLxcStatus>(this.lxcPath(id, '/status/current')),
      this.proxmox.get<PveLxcConfig>(this.lxcPath(id, '/config')),
      summary.status === 'running'
        ? this.proxmox
            .get<PveLxcInterface[]>(this.lxcPath(id, '/interfaces'))
            .catch(() => null)
        : Promise.resolve(null),
    ]);

    return presentContainerDetail(status, config, interfaces);
  }

  /**
   * Historique CPU, mémoire et réseau d'un conteneur.
   *
   * @param id - VMID du conteneur.
   * @param timeframe - Période couverte : dernière heure, journée ou semaine.
   * @returns Les points mesurés, sans ceux où le conteneur était arrêté.
   * @throws `NotFoundException` (404) si le conteneur n'existe pas sur le nœud.
   */
  async getMetrics(
    id: number,
    timeframe: MetricsTimeframe,
  ): Promise<MetricPointDto[]> {
    await this.findContainer(id);
    const points = await this.proxmox.get<PveLxcRrdPoint[]>(
      this.lxcPath(id, `/rrddata?${rrdQuery(timeframe)}`),
    );
    return presentContainerMetrics(points);
  }

  /**
   * Lance une action de cycle de vie. Proxmox l'exécute en tâche de fond :
   * on renvoie l'identifiant de la tâche, à suivre avec le module `tasks`.
   *
   * @param id - VMID du conteneur.
   * @param action - Action à lancer.
   * @returns L'identifiant (UPID) de la tâche créée.
   * @throws `ForbiddenException` (403) si le conteneur est dans `PROTECTED_VMIDS`.
   * @throws `NotFoundException` (404) si le conteneur n'existe pas sur le nœud.
   * @throws `ConflictException` (409) si l'action ne correspond pas à l'état
   * du conteneur (démarrer un conteneur déjà démarré…).
   */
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

    const taskId = await this.proxmox.post<string>(
      this.lxcPath(id, `/status/${action}`),
    );
    this.logger.log(
      `Action ${action} sur le conteneur ${id} : tâche ${taskId}`,
    );
    return { taskId };
  }

  /**
   * Modifie la configuration d'un conteneur. Seuls les champs présents dans
   * `update` sont envoyés ; un champ à `null` est supprimé côté Proxmox.
   *
   * @param id - VMID du conteneur.
   * @param update - Champs à modifier, déjà validés par le schéma Zod.
   * @throws `ForbiddenException` (403) si le conteneur est protégé, ou si le
   * jeton Proxmox n'a pas les droits `VM.Config.*`.
   * @throws `NotFoundException` (404) si le conteneur n'existe pas sur le nœud.
   */
  async updateConfig(
    id: number,
    update: UpdateContainerConfigDto,
  ): Promise<void> {
    this.assertNotProtected(id);
    await this.findContainer(id);

    await this.proxmox.put<null>(
      this.lxcPath(id, '/config'),
      toPveConfigUpdate(update),
    );
    this.logger.log(
      `Configuration du conteneur ${id} modifiée : ${Object.keys(update).join(', ')}`,
    );
  }

  /** Chemin Proxmox d'un conteneur : `/nodes/pve/lxc/105/config`. */
  private lxcPath(id: number, path = ''): string {
    return this.proxmox.nodePath(`/lxc/${id}${path}`);
  }

  /** @throws `ForbiddenException` (403) si le conteneur est dans `PROTECTED_VMIDS`. */
  private assertNotProtected(id: number): void {
    if (this.protectedVmids.has(id)) {
      throw new ForbiddenException(
        `Le conteneur ${id} est protégé : le dashboard n'agit pas dessus`,
      );
    }
  }

  /**
   * Cherche le conteneur dans la liste du nœud. Cette vérification évite
   * qu'un VMID d'une VM ou d'un autre nœud passe pour un conteneur de ce nœud.
   *
   * @throws `NotFoundException` (404) si le conteneur n'existe pas sur le nœud.
   */
  private async findContainer(id: number): Promise<PveLxc> {
    const lxcs = await this.proxmox.get<PveLxc[]>(
      this.proxmox.nodePath('/lxc'),
    );
    const summary = lxcs.find((lxc) => Number(lxc.vmid) === id);
    if (!summary) {
      throw new NotFoundException(
        `Conteneur ${id} introuvable sur le nœud ${this.proxmox.node}`,
      );
    }
    return summary;
  }
}
