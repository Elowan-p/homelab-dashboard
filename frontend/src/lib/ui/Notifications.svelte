<script lang="ts">
	import Icon from './Icon.svelte';
	import type { IconName } from './icons.js';
	import { dismiss, notifications, type Notification } from './notifications.svelte.js';

	const ICONS: Record<Notification['kind'], IconName> = {
		success: 'circle-check',
		error: 'circle-alert',
		info: 'info'
	};
</script>

<div class="toasts" aria-live="polite">
	{#each notifications as notification (notification.id)}
		<div
			class={['toast', notification.kind]}
			role={notification.kind === 'error' ? 'alert' : 'status'}
		>
			<span class="icon"><Icon name={ICONS[notification.kind]} size="1.125rem" /></span>
			<p>{notification.message}</p>
			<button
				type="button"
				class="btn btn-ghost btn-icon btn-sm"
				onclick={() => dismiss(notification.id)}
				aria-label="Fermer la notification"
			>
				<Icon name="close" />
			</button>
		</div>
	{/each}
</div>

<style>
	.toasts {
		position: fixed;
		right: var(--space-5);
		bottom: calc(var(--space-5) + var(--toast-offset, 0px));
		z-index: 30;
		display: grid;
		gap: var(--space-2);
		width: min(24rem, calc(100vw - 2 * var(--space-4)));
	}
	.toast {
		--tone: var(--accent);
		display: flex;
		align-items: flex-start;
		gap: var(--space-3);
		padding: var(--space-3) var(--space-2) var(--space-3) var(--space-4);
		border-radius: var(--radius);
		background: var(--surface);
		border: 1px solid var(--border-strong);
		box-shadow: var(--shadow-lg);
		font-size: var(--text-sm);
		animation: slide-in 0.2s ease-out;
	}
	.toast.success {
		--tone: var(--ok);
	}
	.toast.error {
		--tone: var(--critical);
	}
	.icon {
		display: flex;
		padding-top: 0.1rem;
		color: var(--tone);
	}
	p {
		flex: 1;
		padding-top: 0.1rem;
		overflow-wrap: anywhere;
	}
	@keyframes slide-in {
		from {
			opacity: 0;
			transform: translateY(var(--space-2));
		}
	}
	@media (max-width: 60rem) {
		.toasts {
			right: var(--space-4);
			--toast-offset: 4.5rem;
		}
	}
</style>
