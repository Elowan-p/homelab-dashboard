import {
  CONTAINER_CONFIG_LIMITS as LIMITS,
  type UpdateContainerConfigDto,
} from '@homelab/shared';
import { z } from '../validation.js';

const integerBetween = ({ min, max }: { min: number; max: number }) =>
  z.int().min(min).max(max);

export const updateContainerConfigSchema: z.ZodType<UpdateContainerConfigDto> =
  z
    .strictObject({
      cores: integerBetween(LIMITS.cores).nullable(),
      memoryMb: integerBetween(LIMITS.memoryMb),
      swapMb: integerBetween(LIMITS.swapMb),
      onBoot: z.boolean(),
      description: z
        .string()
        .trim()
        .min(1, { error: 'Notes vides : envoyez null pour les effacer' })
        .max(LIMITS.descriptionMaxLength)
        .nullable(),
    })
    .partial()
    .refine((update) => Object.keys(update).length > 0, {
      error: 'Aucun champ à modifier',
      when: (payload) => payload.issues.length === 0,
    });
