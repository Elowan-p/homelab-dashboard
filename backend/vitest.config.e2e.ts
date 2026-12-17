import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Valeurs factices : prioritaires sur le .env, les tests ne dépendent pas de la machine
    env: {
      PROXMOX_URL: 'https://proxmox.test:8006',
      PROXMOX_NODE: 'pve-test',
      PROXMOX_TOKEN_ID: 'test@pve!e2e',
      PROXMOX_TOKEN_SECRET: 'e2e-secret',
      // Sans dispatcher propre, le service passe par le dispatcher global que les tests remplacent par MockAgent
      PROXMOX_INSECURE_TLS: 'false',
      PROTECTED_VMIDS: '100',
      // Mot de passe « e2e-password », haché à coût réduit (logN=10) pour des tests rapides
      AUTH_USERNAME: 'admin',
      AUTH_PASSWORD_HASH:
        '$scrypt$ln=10,r=8,p=1$5j+QknY/ua0Kpz9taIKm9w$Dwa7laotZOYPb/ZdimXcnn891dsm4z7s8W4u/XH6AYI',
      AUTH_JWT_SECRET: 'e2e-secret-e2e-secret-e2e-secret-e2e',
    },
  },
});
