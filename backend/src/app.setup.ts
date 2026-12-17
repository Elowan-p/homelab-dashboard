import {
  type INestApplication,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { schemaValidationError } from './validation.js';

export function configureApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      exceptionFactory: schemaValidationError,
    }),
  );
  return app;
}
