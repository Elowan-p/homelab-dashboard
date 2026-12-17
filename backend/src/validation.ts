import { BadRequestException } from '@nestjs/common';
import type { StandardSchemaV1 } from '@standard-schema/spec';
import { z } from 'zod';

// Messages d'erreur en français ; les schémas importent z d'ici pour que ce réglage soit toujours appliqué
z.config(z.locales.fr());

export { z };

// Une seule chaîne, comme les autres erreurs de l'API : le front n'affiche que les messages texte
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
