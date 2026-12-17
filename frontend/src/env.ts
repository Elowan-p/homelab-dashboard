import { defineEnvVars } from '@sveltejs/kit/env';

/** Variables d'environnement du frontend, vérifiées au démarrage. */
export const variables = defineEnvVars({
	API_URL: {
		description: 'URL du backend NestJS, ex. `http://localhost:3000`.',
		schema: (value?: string) => {
			if (!value || !URL.canParse(value)) {
				throw new Error(`API_URL doit être une URL complète, ex. http://localhost:3000`);
			}
			return value.replace(/\/+$/, '');
		}
	}
});
