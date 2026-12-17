import { BadRequestException } from '@nestjs/common';
import type { StandardSchemaV1 } from '@standard-schema/spec';
import { z } from 'zod';

z.config(z.locales.fr());

/** Zod, configuré pour produire des messages d'erreur en français. Importez-le d'ici. */
export { z };

/**
 * Transforme les erreurs d'un schéma en une réponse 400 lisible, par exemple
 * `memoryMb : Trop grand : attendu number <= 65536 ; cores : …`.
 * Branchée sur le `StandardSchemaValidationPipe` global.
 *
 * @param issues - Erreurs relevées par le schéma.
 * @returns L'exception à renvoyer au client.
 */
export function schemaValidationError(
  issues: readonly StandardSchemaV1.Issue[],
): BadRequestException {
  return new BadRequestException(
    issues
      .map(({ message, path }) => {
        const keys = (path ?? []).map((segment) =>
          String(typeof segment === 'object' ? segment.key : segment),
        );
        return keys.length > 0 ? `${keys.join('.')} : ${message}` : message;
      })
      .join(' ; '),
  );
}
