import type { LoginRequestDto } from '@homelab/shared';
import { z } from '../common/validation.js';

/** Longueur maximale d'un identifiant ou d'un mot de passe, pour borner le coût du hachage. */
export const MAX_CREDENTIAL_LENGTH = 1024;

const credential = z
  .string({ error: 'texte attendu' })
  .min(1, { error: 'champ requis' })
  .max(MAX_CREDENTIAL_LENGTH, {
    error: `${MAX_CREDENTIAL_LENGTH} caractères maximum`,
  });

/**
 * Schéma du corps de `POST /api/auth/login`. Les champs inconnus sont ignorés.
 * Le type annoté garantit que le schéma reste aligné sur {@link LoginRequestDto}.
 */
export const loginSchema: z.ZodType<LoginRequestDto> = z.object({
  username: credential,
  password: credential,
});
