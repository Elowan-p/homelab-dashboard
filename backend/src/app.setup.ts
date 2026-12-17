import {
  type INestApplication,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { schemaValidationError } from './validation.js';

// Réglages globaux de l'app, partagés par main.ts et les tests e2e (qui ne passent pas par main.ts)
export function configureApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix('api');
  // Ne valide que les paramètres qui déclarent un schéma : @Body({ schema })
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      exceptionFactory: schemaValidationError,
    }),
  );
  return app;
}
