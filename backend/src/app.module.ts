import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module.js';
import { validateEnv } from './config/env.js';
import { ContainersModule } from './containers/containers.module.js';
import { NodeModule } from './node/node.module.js';
import { StorageModule } from './storage/storage.module.js';
import { TasksModule } from './tasks/tasks.module.js';

/**
 * Module racine : il assemble les modules, sans route ni service à lui.
 * La configuration est validée au démarrage par {@link validateEnv} :
 * l'application refuse de démarrer si `.env` est incomplet.
 *
 * Chaque module fonctionnel (`node`, `containers`, `storage`, `tasks`) importe
 * `ProxmoxModule`, qui fournit le client de l'API Proxmox.
 */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    AuthModule,
    NodeModule,
    ContainersModule,
    StorageModule,
    TasksModule,
  ],
})
export class AppModule {}
