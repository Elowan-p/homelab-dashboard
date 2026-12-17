import type { SessionUser } from '#lib/server/session.js';

declare global {
	namespace App {
		interface Locals {
			// Rempli par hooks.server.ts : null sans session valide
			user: SessionUser | null;
			// JWT ajouté par handleFetch aux appels vers le backend
			token: string | null;
		}
		// interface Error {}
		interface PageData {
			// Heure du dernier chargement, affichée dans la barre du haut
			fetchedAt?: string;
			// Compte connecté (+layout.server.ts), null sur la page de connexion
			user?: SessionUser | null;
		}
	}
}
export {};
