import {
  ForbiddenException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Agent, fetch, type Response } from 'undici';
import type { Env } from '../config/env.js';
import { isPveResponse } from './proxmox-api.types.js';

/** Délai maximal d'un appel à Proxmox. */
const PROXMOX_TIMEOUT_MS = 5000;

/** Corps d'une requête d'écriture ; les valeurs `undefined` ne sont pas envoyées. */
export type PveParams = Record<string, string | number | undefined>;

/** Méthodes HTTP utilisées sur l'API Proxmox. */
type HttpMethod = 'GET' | 'POST' | 'PUT';

const toFormEntries = (params: PveParams) =>
  Object.entries(params)
    .filter(
      (entry): entry is [string, string | number] => entry[1] !== undefined,
    )
    .map(([key, value]) => [key, String(value)]);

/**
 * Client HTTP de l'API Proxmox VE (`/api2/json`), authentifié par jeton d'API.
 *
 * C'est le seul endroit du backend qui parle à Proxmox. Il ne connaît aucune
 * fonctionnalité : les services des modules `node`, `containers`, `storage` et
 * `tasks` l'utilisent pour lire et écrire, puis convertissent les réponses en
 * DTO avec leur presenter.
 *
 * Toutes les erreurs deviennent des exceptions HTTP Nest avec un message en
 * français : 503 si Proxmox est injoignable ou répond en erreur, 403 si le
 * jeton n'a pas les droits.
 */
@Injectable()
export class ProxmoxClient {
  /** Nom du nœud surveillé (`PROXMOX_NODE`). */
  readonly node: string;

  private readonly logger = new Logger(ProxmoxClient.name);
  private readonly baseUrl: string;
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

  /** Chemin d'une ressource du nœud : `nodePath('/lxc')` → `/nodes/pve/lxc`. */
  nodePath(path: string): string {
    return `/nodes/${this.node}${path}`;
  }

  /**
   * Lecture.
   *
   * @typeParam T - Type du champ `data` attendu pour ce chemin.
   * @param path - Chemin sous `/api2/json`, paramètres de requête compris.
   */
  get<T>(path: string): Promise<T> {
    return this.request<T>('GET', path);
  }

  /** Création ou lancement d'une action ; `params` est envoyé en formulaire. */
  post<T>(path: string, params?: PveParams): Promise<T> {
    return this.request<T>('POST', path, params);
  }

  /** Modification ; `params` est envoyé en formulaire. */
  put<T>(path: string, params?: PveParams): Promise<T> {
    return this.request<T>('PUT', path, params);
  }

  /**
   * Appelle l'API Proxmox et renvoie le champ `data` de la réponse.
   *
   * Le corps est lu comme `unknown`, puis l'enveloppe `{ data }` est vérifiée
   * par {@link isPveResponse}. Son contenu, lui, est typé par `T` sans être
   * vérifié champ par champ : il suit le contrat documenté de l'API Proxmox,
   * et les presenters tolèrent les champs absents.
   *
   * @throws `ServiceUnavailableException` (503) si Proxmox est injoignable,
   * ne répond pas dans les temps, renvoie une erreur ou une réponse sans `data`.
   * @throws `ForbiddenException` (403) si le jeton Proxmox n'a pas les droits.
   */
  private async request<T>(
    method: HttpMethod,
    path: string,
    params?: PveParams,
  ): Promise<T> {
    let res: Response;
    let body: unknown;
    try {
      res = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: { Authorization: this.authHeader },
        ...(params && { body: new URLSearchParams(toFormEntries(params)) }),
        dispatcher: this.dispatcher,
        signal: AbortSignal.timeout(PROXMOX_TIMEOUT_MS),
      });
      body = res.ok ? await res.json() : null;
    } catch (err) {
      this.logger.error(
        `Appel Proxmox échoué : ${method} ${path}`,
        err instanceof Error ? err.stack : err,
      );
      throw new ServiceUnavailableException('Proxmox injoignable');
    }

    if (!res.ok) throw this.httpError(res, method, path);

    if (!isPveResponse(body)) {
      this.logger.error(`Réponse Proxmox sans champ data : ${method} ${path}`);
      throw new ServiceUnavailableException('Réponse inattendue de Proxmox');
    }
    return body.data as T;
  }

  /** Traduit une réponse d'erreur de Proxmox en exception HTTP, et la journalise. */
  private httpError(
    res: Response,
    method: HttpMethod,
    path: string,
  ): ForbiddenException | ServiceUnavailableException {
    const reason = res.statusText ? ` (${res.statusText})` : '';
    this.logger.error(
      `Proxmox a répondu ${res.status}${reason} : ${method} ${path}`,
    );
    if (res.status === 403) {
      return new ForbiddenException(
        `Proxmox refuse : le jeton du dashboard n'a pas les droits nécessaires${reason}`,
      );
    }
    return new ServiceUnavailableException(
      `Proxmox a répondu en erreur (HTTP ${res.status})${reason}`,
    );
  }
}
