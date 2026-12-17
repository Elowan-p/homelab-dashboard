import type { LoginResponseDto } from '@homelab/shared';
import { callBackend, type BackendResult, type Fetch } from './backend.js';

/**
 * `POST /api/auth/login`. Contrairement aux autres appels, un 401 n'entraîne
 * pas de redirection : il signifie « identifiants incorrects ».
 */
export function login(
	fetch: Fetch,
	username: string,
	password: string
): Promise<BackendResult<LoginResponseDto>> {
	return callBackend(fetch, '/api/auth/login', {
		method: 'POST',
		body: { username, password },
		redirectOn401: false
	});
}
