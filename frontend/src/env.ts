import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	API_URL: {
		description: 'URL du backend NestJS, ex. `http://localhost:3000`.',
		// Refuse une URL invalide au démarrage plutôt qu'à la première requête
		schema: (value?: string) => {
			if (!value || !URL.canParse(value)) {
				throw new Error(`API_URL doit être une URL complète, ex. http://localhost:3000`);
			}
			return value.replace(/\/+$/, '');
		}
	}
});
