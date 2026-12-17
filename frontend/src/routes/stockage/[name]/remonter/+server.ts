import { json } from '@sveltejs/kit';
import { remountStorage } from '#lib/server/storage.js';
import type { RequestHandler } from './$types';

/**
 * Remonte un stockage démonté. Appelée en JavaScript par le bouton
 * « Remonter », depuis n'importe quelle page (bandeau d'alerte compris).
 * Le cookie de session est `SameSite=Lax` : un autre site ne peut pas
 * déclencher cette route au nom de l'utilisateur.
 */
export const POST: RequestHandler = async ({ fetch, params }) => {
	const result = await remountStorage(fetch, params.name);
	if (!result.online) {
		return json({ message: result.error }, { status: result.status ?? 503 });
	}
	return new Response(null, { status: 204 });
};
