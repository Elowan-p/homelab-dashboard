/**
 * Notifications éphémères (« toasts ») affichées en bas de l'écran.
 *
 * @packageDocumentation
 */

/** Notification affichée. */
export interface Notification {
	id: number;
	kind: 'success' | 'error' | 'info';
	message: string;
}

/** Durée d'affichage selon le type : plus longue pour une erreur. */
const DURATION_MS = { success: 5_000, info: 8_000, error: 10_000 };

/** Notifications affichées, état réactif partagé par toute l'application. */
export const notifications = $state<Notification[]>([]);

let nextId = 0;

/**
 * Affiche une notification, retirée automatiquement après un délai.
 *
 * @param kind - Type, qui donne la couleur et la durée.
 * @param message - Texte affiché.
 */
export function notify(kind: Notification['kind'], message: string) {
	const id = ++nextId;
	notifications.push({ id, kind, message });
	setTimeout(() => dismiss(id), DURATION_MS[kind]);
}

/** Retire une notification (bouton de fermeture ou fin du délai). */
export function dismiss(id: number) {
	const index = notifications.findIndex((n) => n.id === id);
	if (index !== -1) notifications.splice(index, 1);
}
