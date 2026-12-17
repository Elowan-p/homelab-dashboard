// Notifications éphémères (« toasts »). Modifiées seulement dans le navigateur, en réponse à un clic :
// cet état au niveau du module n'est donc jamais partagé entre deux requêtes rendues par le serveur.

export interface Notification {
	id: number;
	kind: 'success' | 'error' | 'info';
	message: string;
}

const DURATION_MS = { success: 5_000, info: 8_000, error: 10_000 };

export const notifications = $state<Notification[]>([]);

let nextId = 0;

export function notify(kind: Notification['kind'], message: string) {
	const id = ++nextId;
	notifications.push({ id, kind, message });
	setTimeout(() => dismiss(id), DURATION_MS[kind]);
}

export function dismiss(id: number) {
	const index = notifications.findIndex((n) => n.id === id);
	if (index !== -1) notifications.splice(index, 1);
}
