import { Controller, Get } from '@nestjs/common';
import type { NodeOverviewDto } from '@homelab/shared';
import { ProxmoxService } from './proxmox.service.js';

@Controller('proxmox')
export class ProxmoxController {
  constructor(private readonly proxmox: ProxmoxService) {}

  @Get('overview')
  getOverview(): Promise<NodeOverviewDto> {
    return this.proxmox.getOverview();
  }
}