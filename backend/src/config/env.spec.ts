import { validateEnv } from './env.js';

const raw = {
  PROXMOX_URL: 'https://pve.local:8006/',
  PROXMOX_NODE: 'pve',
  PROXMOX_TOKEN_ID: 'root@pam!dashboard',
  PROXMOX_TOKEN_SECRET: 'the-secret',
};

describe('validateEnv', () => {
  it('lit chaque variable depuis sa propre clé', () => {
    const env = validateEnv(raw);

    expect(env.PROXMOX_TOKEN_ID).toBe('root@pam!dashboard');
    expect(env.PROXMOX_TOKEN_SECRET).toBe('the-secret');
  });

  it("retire le slash final de l'URL et applique les valeurs par défaut", () => {
    expect(validateEnv(raw)).toMatchObject({
      PROXMOX_URL: 'https://pve.local:8006',
      PORT: 3000,
      PROXMOX_INSECURE_TLS: false,
    });
  });

  it('liste les variables obligatoires manquantes', () => {
    expect(() => validateEnv({ PROXMOX_URL: 'https://pve.local:8006' })).toThrow(
      'PROXMOX_NODE, PROXMOX_TOKEN_ID, PROXMOX_TOKEN_SECRET',
    );
  });
});
