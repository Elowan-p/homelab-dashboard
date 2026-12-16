import { defineParams } from '@sveltejs/kit/params';

export const params = defineParams({
	// Identifiant Proxmox : un entier positif. Toute autre valeur donne un 404 sans appeler le backend.
	integer: (param) => (/^\d{1,9}$/.test(param) ? Number(param) : undefined)
});
