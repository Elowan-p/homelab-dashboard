import {
  CONTAINER_CONFIG_LIMITS as LIMITS,
  type UpdateContainerConfigDto,
} from '@homelab/shared';
import { z } from '../common/validation.js';

/** Entier compris entre deux bornes incluses. */
const integerBetween = ({ min, max }: { min: number; max: number }) =>
  z.int().min(min).max(max);

/**
 * Schéma du corps de `PUT /api/proxmox/containers/:id/config`.
 *
 * - Tous les champs sont facultatifs, mais il en faut au moins un.
 * - Un champ inconnu est refusé, pour qu'une faute de frappe ne passe pas inaperçue.
 * - `null` sur `cores` ou `description` efface la valeur dans Proxmox.
 *
 * Les bornes viennent de `CONTAINER_CONFIG_LIMITS`, partagées avec le formulaire.
 */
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
