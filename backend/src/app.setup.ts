import {
  type INestApplication,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { schemaValidationError } from './common/validation.js';

/**
 * Configuration commune à `main.ts` et aux tests e2e : préfixe `/api` et
 * validation des paramètres déclarés avec un schéma (`@Body({ schema })`).
 *
 * @param app - Application Nest créée.
 * @returns La même application, configurée.
 */
export function configureApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      exceptionFactory: schemaValidationError,
    }),
  );
  return app;
}
