import { validateEnv } from './env.js';

const raw = {
  PROXMOX_URL: 'https://pve.local:8006/',
  PROXMOX_NODE: 'pve',
  PROXMOX_TOKEN_ID: 'root@pam!dashboard',
  PROXMOX_TOKEN_SECRET: 'the-secret',
  AUTH_USERNAME: 'admin',
  AUTH_PASSWORD_HASH: '$scrypt$ln=17,r=8,p=1$salt$hash',
  AUTH_JWT_SECRET: 'x'.repeat(32),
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
      PROTECTED_VMIDS: [],
    });
  });

  it('liste les variables obligatoires manquantes', () => {
    expect(() =>
      validateEnv({ PROXMOX_URL: 'https://pve.local:8006' }),
    ).toThrow(
      'PROXMOX_NODE, PROXMOX_TOKEN_ID, PROXMOX_TOKEN_SECRET, AUTH_USERNAME, AUTH_PASSWORD_HASH, AUTH_JWT_SECRET',
    );
  });

  it('refuse un mot de passe en clair à la place du hash', () => {
    expect(() =>
      validateEnv({ ...raw, AUTH_PASSWORD_HASH: 'motdepasse' }),
    ).toThrow('AUTH_PASSWORD_HASH doit être un hash scrypt');
  });

  it('refuse un secret JWT trop court', () => {
    expect(() => validateEnv({ ...raw, AUTH_JWT_SECRET: 'court' })).toThrow(
      'AUTH_JWT_SECRET doit faire au moins 32 octets',
    );
  });

  it('connecte pour 12 h par défaut', () => {
    expect(validateEnv(raw).AUTH_SESSION_TTL).toBe('12h');
  });

  it('lit la liste des conteneurs protégés', () => {
    expect(
      validateEnv({ ...raw, PROTECTED_VMIDS: '100, 101,' }).PROTECTED_VMIDS,
    ).toEqual([100, 101]);
  });

  it('refuse de démarrer avec un identifiant protégé invalide', () => {
    expect(() =>
      validateEnv({ ...raw, PROTECTED_VMIDS: '100,dashboard' }),
    ).toThrow('invalide : dashboard');
  });

  describe('remontage SSH', () => {
    it('est désactivé par défaut', () => {
      expect(validateEnv(raw)).toMatchObject({
        REMOUNT_SSH_TARGET: null,
        REMOUNT_SSH_KEY: null,
      });
    });

    it('lit la cible et la clé ensemble', () => {
      expect(
        validateEnv({
          ...raw,
          REMOUNT_SSH_TARGET: ' root@192.168.1.10 ',
          REMOUNT_SSH_KEY: '/etc/homelab/remount_key',
        }),
      ).toMatchObject({
        REMOUNT_SSH_TARGET: 'root@192.168.1.10',
        REMOUNT_SSH_KEY: '/etc/homelab/remount_key',
      });
    });

    it('exige la clé avec la cible, et refuse une cible qui serait une option', () => {
      expect(() =>
        validateEnv({ ...raw, REMOUNT_SSH_TARGET: 'root@pve' }),
      ).toThrow('REMOUNT_SSH_KEY');
      expect(() =>
        validateEnv({
          ...raw,
          REMOUNT_SSH_TARGET: '-oProxyCommand=x@pve',
          REMOUNT_SSH_KEY: '/k',
        }),
      ).toThrow('REMOUNT_SSH_TARGET');
    });
  });
});
