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
    },
  },
});
