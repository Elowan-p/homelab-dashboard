import { Module } from '@nestjs/common';
import { ProxmoxClient } from './proxmox.client.js';

/**
 * Accès à l'API Proxmox. Ce module n'expose aucune route : il fournit le
 * {@link ProxmoxClient} aux modules fonctionnels qui l'importent.
 */
@Module({
  providers: [ProxmoxClient],
  exports: [ProxmoxClient],
})
export class ProxmoxModule {}
