// Exécuté au runtime comme actions.ts : le back valide avec ces limites, le front en tire les min/max du formulaire.
import type { ContainerConfigDto } from './proxmox.ts';

export type EditableContainerConfigDto = Pick<
  ContainerConfigDto,
  'cores' | 'memoryMb' | 'swapMb' | 'onBoot' | 'description'
>;

// PUT /api/proxmox/containers/:id/config : seuls les champs présents changent.
// cores à null rend tous les cœurs de l'hôte, description à null efface les notes.
export type UpdateContainerConfigDto = Partial<EditableContainerConfigDto>;

// Mémoire et swap en Mio, comme Proxmox
export const CONTAINER_CONFIG_LIMITS = {
  cores: { min: 1, max: 64 },
  memoryMb: { min: 64, max: 65_536 },
  swapMb: { min: 0, max: 65_536 },
  descriptionMaxLength: 8_192,
} as const;
