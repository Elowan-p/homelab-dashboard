import { isRecord } from '@homelab/shared';

/**
 * Lit le message d'erreur d'une réponse en échec. Nest le renvoie dans le
 * champ `message` d'un corps JSON ; tout autre corps (page HTML d'un proxy,
 * JSON d'une autre forme, corps vide) donne `null`.
 *
 * @param res - Réponse HTTP en échec, dont le corps n'a pas encore été lu.
 * @returns Le message à afficher, ou `null` si le corps n'en contient pas.
 */
export async function readErrorMessage(res: Response): Promise<string | null> {
	const body: unknown = await res.json().catch(() => null);
	return isRecord(body) && typeof body.message === 'string' ? body.message : null;
}
