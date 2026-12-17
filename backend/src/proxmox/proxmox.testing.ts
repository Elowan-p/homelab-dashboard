/**
 * Outils des tests unitaires qui simulent l'API Proxmox avec le `MockAgent`
 * d'undici. Exclu du build (`tsconfig.build.json`).
 *
 * @packageDocumentation
 */
import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import {
  type Dispatcher,
  getGlobalDispatcher,
  MockAgent,
  setGlobalDispatcher,
} from 'undici';
import type { Env } from '../config/env.js';
import { ProxmoxClient } from './proxmox.client.js';

/** Configuration des tests : nœud `pve`, conteneur 100 protégé. */
export const TEST_ENV: Env = {
  PORT: 3000,
  PROXMOX_URL: 'https://proxmox.test:8006',
  PROXMOX_NODE: 'pve',
  PROXMOX_TOKEN_ID: 'dash@pve!ro',
  PROXMOX_TOKEN_SECRET: 's3cret',
  PROXMOX_INSECURE_TLS: false,
  PROTECTED_VMIDS: [100],
  AUTH_USERNAME: 'admin',
  AUTH_PASSWORD_HASH: '$scrypt$test',
  AUTH_JWT_SECRET: 'x'.repeat(32),
  AUTH_SESSION_TTL: '12h',
  REMOUNT_SSH_TARGET: null,
  REMOUNT_SSH_KEY: null,
};

/** En-tête d'authentification attendu pour {@link TEST_ENV}. */
export const TEST_AUTH_HEADER = 'PVEAPIToken=dash@pve!ro=s3cret';

/** `ConfigService` qui lit {@link TEST_ENV}. */
export const testConfig = {
  get: (key: keyof Env) => TEST_ENV[key],
} as unknown as ConfigService<Env, true>;

/**
 * Installe un Proxmox simulé avant chaque test du `describe` courant, et le
 * retire après. Les journaux d'erreur sont rendus muets.
 *
 * @returns Le client à passer au service testé, et des raccourcis pour
 * déclarer les réponses de Proxmox.
 */
export function useMockProxmox() {
  let previousDispatcher: Dispatcher;
  let agent: MockAgent;

  beforeEach(() => {
    previousDispatcher = getGlobalDispatcher();
    agent = new MockAgent();
    agent.disableNetConnect();
    setGlobalDispatcher(agent);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
  });

  afterEach(async () => {
    setGlobalDispatcher(previousDispatcher);
    await agent.close();
    vi.restoreAllMocks();
  });

  /** Intercepteur sur l'origine de Proxmox, pour les cas particuliers. */
  const proxmox = () => agent.get(TEST_ENV.PROXMOX_URL);

  return {
    client: () => new ProxmoxClient(testConfig),
    agent: () => agent,
    proxmox,
    /**
     * Répond `{ data }` à un `GET` authentifié.
     *
     * @param path - Chemin sous `/api2/json`, par exemple `/nodes/pve/lxc`.
     */
    replyGet: (path: string, data: unknown) =>
      proxmox()
        .intercept({
          path: `/api2/json${path}`,
          method: 'GET',
          headers: { authorization: TEST_AUTH_HEADER },
        })
        .reply(200, { data }),
  };
}
