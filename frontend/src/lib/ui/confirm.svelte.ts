/**
 * Boîte de confirmation partagée par toute l'application : un seul
 * `<ConfirmDialog />` dans la mise en page, appelé par {@link confirm}.
 *
 * @packageDocumentation
 */

/** Question posée avant une action risquée. */
export interface ConfirmRequest {
	title: string;
	message: string;
	confirmLabel: string;
	/** `danger` colore le bouton de confirmation en rouge. */
	tone?: 'danger' | 'primary';
}

interface PendingConfirm extends ConfirmRequest {
	resolve: (confirmed: boolean) => void;
}

/** Question affichée, `null` quand la boîte est fermée. */
export const confirmation = $state<{ current: PendingConfirm | null }>({ current: null });

/**
 * Ouvre la boîte de confirmation.
 *
 * @returns `true` si l'utilisateur confirme, `false` s'il annule ou ferme.
 */
export function confirm(request: ConfirmRequest): Promise<boolean> {
	settle(false);
	return new Promise((resolve) => {
		confirmation.current = { ...request, resolve };
	});
}

/** Ferme la boîte et donne la réponse à l'appelant. */
export function settle(confirmed: boolean) {
	const pending = confirmation.current;
	confirmation.current = null;
	pending?.resolve(confirmed);
}
