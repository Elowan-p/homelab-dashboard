<script lang="ts">
	import Icon from './Icon.svelte';
	import { confirmation, settle } from './confirm.svelte.js';

	let dialog = $state<HTMLDialogElement>();
	const request = $derived(confirmation.current);

	$effect(() => {
		if (!dialog) return;
		if (request && !dialog.open) {
			dialog.returnValue = '';
			dialog.showModal();
		} else if (!request && dialog.open) {
			dialog.close();
		}
	});

	function onclose() {
		if (confirmation.current) settle(dialog?.returnValue === 'confirm');
	}
</script>

<dialog
	bind:this={dialog}
	{onclose}
	aria-labelledby="confirm-title"
	aria-describedby="confirm-message"
>
	{#if request}
		<form method="dialog">
			<div class={['icon', request.tone ?? 'danger']} aria-hidden="true">
				<Icon name={request.tone === 'primary' ? 'info' : 'alert'} size="1.25rem" />
			</div>
			<div class="text">
				<h2 id="confirm-title">{request.title}</h2>
				<p id="confirm-message">{request.message}</p>
			</div>
			<div class="buttons">
				<button class="btn" value="cancel">Annuler</button>
				<button
					class={['btn', request.tone === 'primary' ? 'btn-primary' : 'btn-danger-solid']}
					value="confirm"
				>
					{request.confirmLabel}
				</button>
			</div>
		</form>
	{/if}
</dialog>

<style>
	dialog {
		width: min(28rem, calc(100vw - 2 * var(--space-4)));
		padding: var(--space-6);
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-lg);
		background: var(--surface);
		color: var(--text);
		box-shadow: var(--shadow-lg);
	}
	dialog[open] {
		animation: pop 0.16s ease-out;
	}
	dialog::backdrop {
		background: rgb(5 7 10 / 0.6);
		backdrop-filter: blur(3px);
	}
	form {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: var(--space-4);
	}
	.icon {
		--tone: var(--critical);
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 50%;
		color: var(--tone);
		background: color-mix(in srgb, var(--tone) 14%, transparent);
	}
	.icon.primary {
		--tone: var(--accent);
	}
	.text {
		display: grid;
		gap: var(--space-2);
		padding-top: var(--space-1);
	}
	h2 {
		font-size: var(--text-lg);
	}
	p {
		color: var(--muted);
		font-size: var(--text-sm);
	}
	.buttons {
		grid-column: 1 / -1;
		display: flex;
		justify-content: flex-end;
		gap: var(--space-2);
		padding-top: var(--space-2);
	}
	@keyframes pop {
		from {
			opacity: 0;
			transform: translateY(6px) scale(0.98);
		}
	}
</style>
