<script lang="ts">
	import type { StorageDetailDto } from '@homelab/shared';
	import { formatBytes, usageRatio } from '#lib/ui/format.js';
	import { contentLabel, STORAGE_PROBLEM_LABELS, storageProblem } from '#lib/storage/storage.js';
	import RemountButton from '#lib/storage/RemountButton.svelte';
	import UsageBar from '#lib/ui/UsageBar.svelte';

	let { storages }: { storages: StorageDetailDto[] } = $props();
</script>

<section class="card" aria-labelledby="storage-details-title">
	<h2 id="storage-details-title" class="card-title">Stockages Proxmox</h2>

	{#if storages.length === 0}
		<p class="muted note">Aucun stockage visible.</p>
	{:else}
		<ul>
			{#each storages as storage (storage.name)}
				{@const problem = storageProblem(storage)}
				<li
					class={{ inactive: problem !== null, alert: problem !== null && problem !== 'disabled' }}
				>
					<div class="head">
						<span class="name mono">{storage.name}</span>
						<span class="pills">
							{#if problem}
								<span class="pill state">{STORAGE_PROBLEM_LABELS[problem]}</span>
							{/if}
							{#if storage.isMountpoint}<span class="pill">Point de montage</span>{/if}
							<span class="pill">{storage.type}</span>
						</span>
					</div>

					{#if storage.path}
						<p class="path mono">{storage.path}</p>
					{/if}

					{#if storage.remountable}
						<div><RemountButton name={storage.name} path={storage.path} /></div>
					{/if}

					{#if problem === null && storage.usage}
						<UsageBar
							label="Occupation"
							ariaLabel="Occupation de {storage.name}"
							ratio={usageRatio(storage.usage)}
							detail="{formatBytes(storage.usage.usedBytes)} / {formatBytes(
								storage.usage.totalBytes
							)}"
						/>
					{:else if problem === null}
						<p class="muted note">Pas de données d’occupation</p>
					{/if}

					{#if storage.content.length > 0}
						<p class="content muted">
							<span class="visually-hidden">Contenu :</span>
							{storage.content.map(contentLabel).join(' · ')}
						</p>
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
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: baseline;
		gap: var(--space-2);
	}
	.name {
		font-weight: 500;
	}
	.pills {
		display: inline-flex;
		flex-wrap: wrap;
		gap: var(--space-1);
	}
	.path {
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
	}
	.note,
	.content {
		font-size: var(--text-sm);
	}

	li.inactive .name {
		color: var(--muted);
	}
	li.alert .state {
		color: var(--critical);
		font-weight: 600;
		background: color-mix(in srgb, var(--critical) 14%, var(--surface));
		border-color: color-mix(in srgb, var(--critical) 55%, var(--border));
	}
</style>
