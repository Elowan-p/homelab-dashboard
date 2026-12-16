import type { NodeOverviewDto, ServiceStatusDto } from '#lib/types.js';

// Le backend fait 3 appels Proxmox de 5 s max chacun, en parallèle : on lui laisse un peu de marge
const TIMEOUT_MS = 8_000;

/**
 * Récupère la vue du nœud Proxmox auprès du backend.
 * Ne lève jamais d'erreur : un échec devient `{ online: false }` pour que la page reste affichable.
 */
export async function getProxmoxOverview(
	fetch: typeof globalThis.fetch,
	apiUrl: string
): Promise<ServiceStatusDto<NodeOverviewDto>> {
	let res: Response;
	try {
		res = await fetch(`${apiUrl}/api/proxmox/overview`, {
			signal: AbortSignal.timeout(TIMEOUT_MS)
		});
	} catch (err) {
		console.error(`Backend injoignable (${apiUrl})`, err);
		return { online: false, error: 'Backend injoignable' };
	}

	if (!res.ok) {
		return { online: false, error: await readErrorMessage(res) };
	}
	return { online: true, data: (await res.json()) as NodeOverviewDto };
}

// Les erreurs Nest ont la forme { statusCode, message, error } ; on garde le message s'il existe
async function readErrorMessage(res: Response): Promise<string> {
	try {
		const body = (await res.json()) as { message?: unknown };
		if (typeof body.message === 'string') return body.message;
	} catch {
		// Corps vide ou non JSON : on retombe sur le code HTTP
	}
	return `Erreur ${res.status} du backend`;
}
