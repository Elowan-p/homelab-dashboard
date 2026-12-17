import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module.js';
import { validateEnv } from './config/env.js';
import { ProxmoxModule } from './proxmox/proxmox.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    // Avant les modules métier : son garde global protège toutes leurs routes
    AuthModule,
    ProxmoxModule,
  ],
})
export class AppModule {}
