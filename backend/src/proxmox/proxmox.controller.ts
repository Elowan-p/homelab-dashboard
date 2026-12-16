import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import type { ContainerDetailDto, NodeOverviewDto } from '@homelab/shared';
import { ProxmoxService } from './proxmox.service.js';

@Controller('proxmox')
export class ProxmoxController {
  constructor(private readonly proxmox: ProxmoxService) {}

  @Get('overview')
  getOverview(): Promise<NodeOverviewDto> {
    return this.proxmox.getOverview();
  }

  @Get('containers/:id')
  getContainer(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ContainerDetailDto> {
    return this.proxmox.getContainer(id);
  }
}
