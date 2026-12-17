import {
  BadGatewayException,
  GatewayTimeoutException,
  Logger,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { TEST_ENV } from '../proxmox/proxmox.testing.js';
import { HostMountRunner, type RunCommand } from './host-mount.runner.js';

const configWith = (env: Partial<Env>) =>
  ({
    get: (key: keyof Env) => ({ ...TEST_ENV, ...env })[key],
  }) as unknown as ConfigService<Env, true>;

const SSH_ENV = {
  REMOUNT_SSH_TARGET: 'root@pve.lan',
  REMOUNT_SSH_KEY: '/etc/homelab/remount_key',
};

describe('HostMountRunner', () => {
  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  const runner = (run: RunCommand, env: Partial<Env> = SSH_ENV) =>
    new HostMountRunner(configWith(env), run);

  it('est désactivé sans cible SSH', () => {
    expect(runner(vi.fn(), {}).enabled).toBe(false);
    expect(runner(vi.fn()).enabled).toBe(true);
  });

  it('lance ssh sans shell, avec la clé dédiée et le chemin en seul argument', async () => {
    const run = vi.fn<RunCommand>().mockResolvedValue({ code: 0, stderr: '' });

    await runner(run).mount('/mnt/storex');

    const [file, args] = run.mock.calls[0];
    expect(file).toBe('ssh');
    expect(args).toEqual(
      expect.arrayContaining([
        '-i',
        '/etc/homelab/remount_key',
        'BatchMode=yes',
        'StrictHostKeyChecking=yes',
      ]),
    );
    expect(args.slice(-2)).toEqual(['root@pve.lan', '/mnt/storex']);
  });

  it.each(['/mnt/storex; reboot', '/mnt/../etc', 'mnt/storex', '/mnt/st orex'])(
    "refuse le chemin « %s » sans contacter l'hôte",
    async (path) => {
      const run = vi.fn<RunCommand>();

      await expect(runner(run).mount(path)).rejects.toBeInstanceOf(
        BadGatewayException,
      );
      expect(run).not.toHaveBeenCalled();
    },
  );

  it("reprend l'erreur de mount quand le disque est absent", async () => {
    const run = vi.fn<RunCommand>().mockResolvedValue({
      code: 32,
      stderr: 'mount: /mnt/storex: special device UUID=1234 does not exist.\n',
    });

    await expect(runner(run).mount('/mnt/storex')).rejects.toThrow(
      'Montage de /mnt/storex impossible : mount: /mnt/storex: special device UUID=1234 does not exist.',
    );
  });

  it('distingue une connexion SSH impossible et un hôte trop lent', async () => {
    const refused = vi.fn<RunCommand>().mockResolvedValue({
      code: 255,
      stderr: 'Host key verification failed.',
    });
    await expect(runner(refused).mount('/mnt/storex')).rejects.toThrow(
      "Connexion SSH à l'hôte impossible : Host key verification failed.",
    );

    const slow = vi
      .fn<RunCommand>()
      .mockResolvedValue({ code: null, stderr: '' });
    await expect(runner(slow).mount('/mnt/storex')).rejects.toBeInstanceOf(
      GatewayTimeoutException,
    );
  });
});
