declare global {
	namespace App {
		// interface Locals {}
		// interface Error {}
		interface PageData {
			// Heure du dernier chargement, affichée dans la barre du haut
			fetchedAt?: string;
		}
	}
}
export {};
