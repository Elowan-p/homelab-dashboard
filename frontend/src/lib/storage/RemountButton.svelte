<script lang="ts">
	import { invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import ConfirmDialog from '#lib/ui/ConfirmDialog.svelte';
	import { notify } from '#lib/ui/notifications.svelte.js';
	import { requestRemount } from './remount.js';

	let { name, path }: { name: string; path: string | null } = $props();

	let dialog = $state<{
		ask: (question: { title: string; message: string; confirmLabel: string }) => Promise<boolean>;
	}>();
	let pending = $state(false);

	async function remount() {
		if (pending) return;
		const confirmed = await dialog?.ask({
			title: `Remonter ${name} ?`,
			message: `Le dashboard demande à l’hôte de monter ${path ?? 'ce disque'}. Les conteneurs démarrés pendant que le disque était absent peuvent encore voir un dossier vide : redémarrez-les ensuite.`,
			confirmLabel: 'Remonter'
		});
		if (!confirmed) return;

		pending = true;
		try {
			const outcome = await requestRemount(
				fetch,
				resolve('/stockage/[name]/remonter', { name: encodeURIComponent(name) })
			);
			if (outcome.ok) {
				notify('success', `${name} est remonté.`);
			} else {
				notify('error', `${name} : ${outcome.message}`);
			}
		} finally {
			pending = false;
		}
		await invalidate('app:proxmox');
	}
</script>

<button type="button" onclick={remount} disabled={pending} aria-busy={pending}>
	{#if pending}<span class="spinner" aria-hidden="true"></span>{/if}
	{pending ? 'Remontage…' : 'Remonter'}
</button>

<ConfirmDialog bind:this={dialog} />

<style>
	button {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		padding: var(--space-1) var(--space-3);
		border-radius: var(--radius-sm);
		border: 1px solid color-mix(in srgb, var(--critical) 55%, var(--border));
		background: var(--surface);
		color: var(--critical);
		font-size: var(--text-sm);
		font-weight: 500;
		cursor: pointer;
		white-space: nowrap;
	}
	button:hover:not(:disabled) {
		background: color-mix(in srgb, var(--critical) 10%, var(--surface));
	}
	button:disabled {
		cursor: progress;
		color: var(--muted);
	}
	.spinner {
		width: 0.85em;
		height: 0.85em;
		border: 2px solid currentColor;
		border-right-color: transparent;
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
</style>
