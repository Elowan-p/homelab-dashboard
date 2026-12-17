<script lang="ts">
	import { dismiss, notifications } from '#lib/notifications.svelte.js';
</script>

<!-- Toujours présente dans la page : un lecteur d'écran n'annonce que ce qui s'ajoute à une zone déjà là -->
<div class="toasts" aria-live="polite">
	{#each notifications as notification (notification.id)}
		<div class={['toast', notification.kind]}>
			<p>{notification.message}</p>
			<button type="button" onclick={() => dismiss(notification.id)} aria-label="Fermer">×</button>
		</div>
	{/each}
</div>

<style>
	.toasts {
		position: fixed;
		right: var(--space-5);
		bottom: var(--space-5);
		z-index: 2;
		display: grid;
		gap: var(--space-2);
		width: min(24rem, calc(100vw - 2 * var(--space-5)));
	}
	.toast {
		display: flex;
		align-items: flex-start;
		gap: var(--space-3);
		padding: var(--space-3) var(--space-4);
		border-radius: var(--radius-sm);
		background: var(--surface);
		border: 1px solid var(--border);
		border-left: 4px solid var(--muted);
		box-shadow: 0 8px 24px rgb(0 0 0 / 0.25);
		font-size: var(--text-sm);
		animation: slide-in 0.2s ease-out;
	}
	.toast.success {
		border-left-color: var(--ok);
	}
	.toast.error {
		border-left-color: var(--critical);
	}
	p {
		flex: 1;
		overflow-wrap: anywhere;
	}
	button {
		border: none;
		background: none;
		color: var(--muted);
		font-size: var(--text-lg);
		line-height: 1;
		padding: 0;
		cursor: pointer;
	}
	button:hover {
		color: var(--text);
	}
	@keyframes slide-in {
		from {
			opacity: 0;
			transform: translateY(var(--space-2));
		}
	}
</style>
