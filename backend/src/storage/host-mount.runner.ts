import { execFile } from 'node:child_process';
import {
  BadGatewayException,
  GatewayTimeoutException,
  Inject,
  Injectable,
  Logger,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';

/** Un `mount` de disque USB peut prendre quelques secondes, pas plus. */
const TIMEOUT_MS = 30_000;

/** Code de sortie de `ssh` quand la connexion elle-même échoue. */
const SSH_CONNECTION_FAILED = 255;

/** Chemin absolu simple : pas d'espace, pas de `..`, pas de caractère spécial. */
const SAFE_PATH = /^\/[A-Za-z0-9._/-]+$/;

/** Issue d'une commande, pour {@link HostMountRunner}. */
export interface CommandResult {
  /** Code de sortie, `null` si la commande a été tuée (délai dépassé). */
  code: number | null;
  stderr: string;
}

/** Jeton d'injection de {@link RunCommand}, fourni seulement par les tests. */
export const RUN_COMMAND = Symbol('RUN_COMMAND');

/** Lance une commande sans shell ; remplaçable dans les tests. */
export type RunCommand = (
  file: string,
  args: string[],
  timeoutMs: number,
) => Promise<CommandResult>;

const runCommand: RunCommand = (file, args, timeoutMs) =>
  new Promise((resolve) => {
    execFile(file, args, { timeout: timeoutMs }, (error, _stdout, stderr) => {
      if (!error) return resolve({ code: 0, stderr });
      const code = typeof error.code === 'number' ? error.code : null;
      resolve({
        code: error.killed ? null : code,
        stderr: stderr || error.message,
      });
    });
  });

/**
 * Remonte un point de montage sur l'hôte Proxmox, par SSH.
 *
 * La clé utilisée est limitée côté hôte par `command="…/homelab-remount"`
 * dans `authorized_keys` : le chemin envoyé n'est qu'un argument de ce script,
 * qui ne monte que des points de montage listés dans `/etc/fstab`
 * (voir `backend/scripts/homelab-remount.sh`).
 */
@Injectable()
export class HostMountRunner {
  private readonly logger = new Logger(HostMountRunner.name);
  private readonly target: string | null;
  private readonly key: string | null;
  private readonly run: RunCommand;

  constructor(
    config: ConfigService<Env, true>,
    @Optional() @Inject(RUN_COMMAND) run?: RunCommand,
  ) {
    this.run = run ?? runCommand;
    this.target = config.get('REMOUNT_SSH_TARGET', { infer: true });
    this.key = config.get('REMOUNT_SSH_KEY', { infer: true });
  }

  /** `true` si `REMOUNT_SSH_TARGET` et `REMOUNT_SSH_KEY` sont configurés. */
  get enabled(): boolean {
    return this.target !== null && this.key !== null;
  }

  /**
   * Monte `mountPath` sur l'hôte.
   *
   * @throws `BadGatewayException` (502) si la connexion SSH ou le montage
   * échoue ; le message reprend l'erreur de l'hôte.
   * @throws `GatewayTimeoutException` (504) si l'hôte ne répond pas à temps.
   */
  async mount(mountPath: string): Promise<void> {
    if (!this.target || !this.key) {
      throw new Error('Remontage SSH non configuré');
    }
    if (!SAFE_PATH.test(mountPath) || mountPath.includes('..')) {
      throw new BadGatewayException(`Chemin de montage refusé : ${mountPath}`);
    }

    const { code, stderr } = await this.run(
      'ssh',
      [
        '-i',
        this.key,
        '-o',
        'BatchMode=yes',
        '-o',
        'IdentitiesOnly=yes',
        '-o',
        'StrictHostKeyChecking=yes',
        '-o',
        'ConnectTimeout=10',
        this.target,
        mountPath,
      ],
      TIMEOUT_MS,
    );

    if (code === 0) {
      this.logger.log(`${mountPath} remonté sur l'hôte`);
      return;
    }

    const detail = lastLine(stderr);
    this.logger.error(
      `Remontage de ${mountPath} en échec (code ${code ?? 'délai dépassé'}) : ${detail}`,
    );
    if (code === null) {
      throw new GatewayTimeoutException(
        `L'hôte n'a pas répondu à temps pour monter ${mountPath}`,
      );
    }
    if (code === SSH_CONNECTION_FAILED) {
      throw new BadGatewayException(
        `Connexion SSH à l'hôte impossible : ${detail}`,
      );
    }
    throw new BadGatewayException(
      `Montage de ${mountPath} impossible : ${detail}`,
    );
  }
}

/** Dernière ligne non vide d'une sortie d'erreur, la plus parlante. */
const lastLine = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .at(-1) ?? 'erreur inconnue';
