<script lang="ts">
	import type { StorageSummaryDto } from '#lib/types.js';
	import { formatBytes, usageRatio } from '#lib/format.js';
	import UsageBar from './UsageBar.svelte';

	let { storages }: { storages: StorageSummaryDto[] } = $props();
</script>

<section class="card" aria-labelledby="storages-title">
	<h2 id="storages-title">Stockages</h2>

	{#if storages.length === 0}
		<p class="muted">Aucun stockage visible.</p>
	{:else}
		<ul>
			{#each storages as storage (storage.name)}
				<li class={{ inactive: !storage.active }}>
					<div class="head">
						<span class="name">{storage.name}</span>
						<span class="type">{storage.type}</span>
					</div>
					{#if !storage.active}
						<p class="muted">Inactif</p>
					{:else if storage.usage}
						<UsageBar
							label="Occupation"
							ariaLabel="Occupation de {storage.name}"
							ratio={usageRatio(storage.usage)}
							detail="{formatBytes(storage.usage.usedBytes)} / {formatBytes(
								storage.usage.totalBytes
							)}"
						/>
					{:else}
						<p class="muted">Pas de données d’occupation</p>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.card {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 1.25rem;
		display: grid;
		gap: 1rem;
		align-content: start;
		min-width: 0;
	}
	h2 {
		font-size: 1.125rem;
	}

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 1rem;
	}
	li {
		display: grid;
		gap: 0.5rem;
	}
	li + li {
		padding-top: 1rem;
		border-top: 1px solid var(--border);
	}

	.head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 0.5rem;
	}
	.name {
		font-family: var(--mono);
		font-weight: 500;
	}
	.type {
		font-size: 0.75rem;
		color: var(--muted);
		background: var(--surface-2);
		border: 1px solid var(--border);
		border-radius: 999px;
		padding: 0.05rem 0.5rem;
	}

	.muted {
		margin: 0;
		color: var(--muted);
		font-size: 0.875rem;
	}
	li.inactive .name {
		color: var(--muted);
	}
</style>
