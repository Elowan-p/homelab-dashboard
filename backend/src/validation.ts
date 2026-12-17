import { BadRequestException } from '@nestjs/common';
import type { StandardSchemaV1 } from '@standard-schema/spec';
import { z } from 'zod';

z.config(z.locales.fr());

export { z };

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
