import type { ContainerConfigDto } from './proxmox.ts';

export type EditableContainerConfigDto = Pick<
  ContainerConfigDto,
  'cores' | 'memoryMb' | 'swapMb' | 'onBoot' | 'description'
>;

export type UpdateContainerConfigDto = Partial<EditableContainerConfigDto>;

export const CONTAINER_CONFIG_LIMITS = {
  cores: { min: 1, max: 64 },
  memoryMb: { min: 64, max: 65_536 },
  swapMb: { min: 0, max: 65_536 },
  descriptionMaxLength: 8_192,
} as const;
