<script lang="ts">
	// Boîte de confirmation native : showModal() bloque le reste de la page, Échap annule.
	// Usage : <ConfirmDialog bind:this={dialog} /> puis `if (await dialog.ask(...))`.

	let dialog = $state<HTMLDialogElement>();
	let title = $state('');
	let message = $state('');
	let confirmLabel = $state('Confirmer');
	let settle: ((confirmed: boolean) => void) | undefined;

	export function ask(options: {
		title: string;
		message: string;
		confirmLabel: string;
	}): Promise<boolean> {
		({ title, message, confirmLabel } = options);
		if (!dialog) return Promise.resolve(false);
		dialog.returnValue = '';
		dialog.showModal();
		return new Promise((resolve) => (settle = resolve));
	}

	// <form method="dialog"> ferme la boîte avec la valeur du bouton cliqué ; Échap la ferme sans valeur
	function onclose() {
		settle?.(dialog?.returnValue === 'confirm');
		settle = undefined;
	}
</script>

<dialog bind:this={dialog} {onclose} aria-labelledby="confirm-title">
	<form method="dialog">
		<h2 id="confirm-title">{title}</h2>
		<p>{message}</p>
		<!-- Annuler en premier : c'est lui qui reçoit le focus à l'ouverture -->
		<div class="buttons">
			<button value="cancel">Annuler</button>
			<button value="confirm" class="danger">{confirmLabel}</button>
		</div>
	</form>
</dialog>

<style>
	dialog {
		width: min(28rem, calc(100vw - 2 * var(--space-5)));
		padding: var(--space-5);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--text);
	}
	dialog::backdrop {
		background: rgb(0 0 0 / 0.5);
	}
	form {
		display: grid;
		gap: var(--space-4);
	}
	h2 {
		font-size: var(--text-lg);
	}
	.buttons {
		display: flex;
		justify-content: flex-end;
		gap: var(--space-2);
	}
	button {
		padding: var(--space-2) var(--space-4);
		border-radius: var(--radius-sm);
		border: 1px solid var(--border);
		background: var(--surface-2);
		color: var(--text);
		cursor: pointer;
	}
	.danger {
		background: var(--critical);
		border-color: var(--critical);
		color: #fff;
		font-weight: 600;
	}
</style>
