<script lang="ts">
	import { invalidate } from '$app/navigation';
	import ContainerList from '#lib/components/ContainerList.svelte';
	import NodeCard from '#lib/components/NodeCard.svelte';
	import StorageList from '#lib/components/StorageList.svelte';
	import type { PageProps } from './$types';

	// Deviendra une préférence utilisateur (DashboardPrefsDto.refreshIntervalSeconds)
	const REFRESH_SECONDS = 30;

	let { data }: PageProps = $props();
	let refreshing = $state(false);

	const proxmox = $derived(data.proxmox);
	const updatedAt = $derived(new Date(data.fetchedAt).toLocaleTimeString('fr-FR'));

	async function refresh() {
		if (refreshing) return;
		refreshing = true;
		try {
			await invalidate('app:proxmox');
		} finally {
			refreshing = false;
		}
	}

	// Rafraîchissement automatique, en pause tant que l'onglet est caché
	$effect(() => {
		const timer = setInterval(() => {
			if (!document.hidden) void refresh();
		}, REFRESH_SECONDS * 1000);
		return () => clearInterval(timer);
	});
</script>

<svelte:head>
	<title>{proxmox.online ? `${proxmox.data.name} · Homelab` : 'Homelab'}</title>
</svelte:head>

<!-- Au retour sur l'onglet, on rafraîchit tout de suite plutôt que d'attendre le prochain tick -->
<svelte:document onvisibilitychange={() => !document.hidden && void refresh()} />

<main>
	<header class="top">
		<div>
			<h1>Homelab</h1>
			<p class="muted">
				Mis à jour à <time datetime={data.fetchedAt}>{updatedAt}</time>
			</p>
		</div>
		<button type="button" onclick={refresh} disabled={refreshing} aria-busy={refreshing}>
			<span class={['icon', { spinning: refreshing }]} aria-hidden="true">↻</span>
			{refreshing ? 'Actualisation…' : 'Actualiser'}
		</button>
	</header>

	{#if proxmox.online}
		<NodeCard node={proxmox.data} />
		<div class="columns">
			<ContainerList containers={proxmox.data.containers} />
			<StorageList storages={proxmox.data.storages} />
		</div>
	{:else}
		<section class="error" role="alert" aria-labelledby="error-title">
			<h2 id="error-title">Données indisponibles</h2>
			<p>{proxmox.error}</p>
			<p class="muted">Nouvel essai automatique toutes les {REFRESH_SECONDS} secondes.</p>
		</section>
	{/if}
</main>

<style>
	main {
		max-width: 72rem;
		margin: 0 auto;
		padding: 2rem 1.25rem 3rem;
		display: grid;
		gap: var(--gap);
	}

	.top {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		margin-bottom: 0.5rem;
	}
	h1 {
		font-size: 1.75rem;
		letter-spacing: -0.01em;
	}
	.muted {
		margin: 0.15rem 0 0;
		color: var(--muted);
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
	}

	button {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 0.9rem;
		border-radius: 8px;
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--text);
		cursor: pointer;
	}
	button:hover:not(:disabled) {
		background: var(--surface-2);
	}
	button:disabled {
		cursor: progress;
		color: var(--muted);
	}
	.icon {
		display: inline-block;
		font-size: 1.1em;
		line-height: 1;
	}
	.spinning {
		animation: spin 0.8s linear infinite;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.columns {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(16rem, 1fr);
		gap: var(--gap);
		align-items: start;
	}
	@media (max-width: 52rem) {
		.columns {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	.error {
		background: color-mix(in srgb, var(--critical) 10%, var(--surface));
		border: 1px solid color-mix(in srgb, var(--critical) 45%, var(--border));
		border-radius: var(--radius);
		padding: 1.25rem;
	}
	.error h2 {
		font-size: 1.125rem;
		color: var(--critical);
	}
	.error p {
		margin: 0.5rem 0 0;
	}
</style>
