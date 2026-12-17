<script lang="ts">
	import type { StorageSummaryDto } from '@homelab/shared';
	import { formatBytes, usageRatio } from '#lib/ui/format.js';
	import UsageBar from '#lib/ui/UsageBar.svelte';

	let { storages, title = 'Stockages' }: { storages: StorageSummaryDto[]; title?: string } =
		$props();
</script>

<section class="card" aria-labelledby="storages-title">
	<h2 id="storages-title" class="card-title">{title}</h2>

	{#if storages.length === 0}
		<p class="muted note">Aucun stockage visible.</p>
	{:else}
		<ul>
			{#each storages as storage (storage.name)}
				<li class={{ inactive: !storage.active }}>
					<div class="head">
						<span class="name mono">{storage.name}</span>
						<span class="pill">{storage.type}</span>
					</div>
					{#if !storage.active}
						<p class="muted note">Inactif</p>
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
						<p class="muted note">Pas de données d’occupation</p>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--space-4);
	}
	li {
		display: grid;
		gap: var(--space-2);
	}
	li + li {
		padding-top: var(--space-4);
		border-top: 1px solid var(--border);
	}

	.head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: var(--space-2);
	}
	.name {
		font-weight: 500;
	}
	.note {
		font-size: var(--text-sm);
	}
	li.inactive .name {
		color: var(--muted);
	}
</style>
