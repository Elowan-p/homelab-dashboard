import type { INestApplication } from '@nestjs/common';

// Réglages globaux de l'app, partagés par main.ts et les tests e2e (qui ne passent pas par main.ts)
export function configureApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix('api');
  return app;
}
