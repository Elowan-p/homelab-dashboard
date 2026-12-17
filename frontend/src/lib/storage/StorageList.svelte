<script lang="ts">
	import type { StorageSummaryDto } from '@homelab/shared';
	import { formatBytes, formatPercent, usageLevel, usageRatio } from '#lib/ui/format.js';
	import Icon from '#lib/ui/Icon.svelte';

	let { storages }: { storages: StorageSummaryDto[] } = $props();
</script>

{#if storages.length === 0}
	<div class="card empty">
		<Icon name="storage" size="1.75rem" />
		<p>Aucun stockage visible.</p>
	</div>
{:else}
	<ul class="storages">
		{#each storages as storage (storage.name)}
			{@const ratio = storage.usage ? usageRatio(storage.usage) : 0}
			<li class={['item', storage.usage && storage.active ? usageLevel(ratio) : 'unknown']}>
				<div class="head">
					<span class="icon" aria-hidden="true"><Icon name="database" /></span>
					<span class="name mono">{storage.name}</span>
					<span class="pill">{storage.type}</span>
				</div>
				{#if !storage.active}
					<p class="state"><span class="badge critical">Indisponible</span></p>
				{:else if storage.usage}
					<div class="usage">
						<span class="percent num">{formatPercent(ratio * 100)}</span>
						<span class="muted num">
							{formatBytes(storage.usage.usedBytes)} / {formatBytes(storage.usage.totalBytes)}
						</span>
					</div>
					<div
						class="track"
						role="meter"
						aria-label="Occupation de {storage.name}"
						aria-valuemin={0}
						aria-valuemax={100}
						aria-valuenow={Math.round(ratio * 100)}
						aria-valuetext="{formatBytes(storage.usage.usedBytes)} sur {formatBytes(
							storage.usage.totalBytes
						)}"
					>
						<div class="fill" style:width="{Math.round(ratio * 100)}%"></div>
					</div>
				{:else}
					<p class="state muted">Pas de données d’occupation</p>
				{/if}
			</li>
		{/each}
	</ul>
{/if}

<style>
	.storages {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
		gap: var(--gap);
	}
	.item {
		--level: var(--ok);
		display: grid;
		gap: var(--space-2);
		align-content: start;
		padding: 0.875rem var(--space-4);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		box-shadow: var(--shadow-sm);
	}
	.item.warn {
		--level: var(--warn);
	}
	.item.critical {
		--level: var(--critical);
	}
	.head {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		min-width: 0;
	}
	.icon {
		display: flex;
		color: var(--faint);
	}
	.name {
		flex: 1;
		font-weight: 600;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.usage {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--space-2);
		font-size: var(--text-sm);
	}
	.percent {
		font-size: var(--text-lg);
		font-weight: 650;
		color: var(--level);
	}
	.track {
		height: 0.3125rem;
		border-radius: var(--radius-pill);
		background: var(--track);
		overflow: hidden;
	}
	.fill {
		height: 100%;
		border-radius: inherit;
		background: var(--level);
	}
	.state {
		font-size: var(--text-sm);
	}
</style>
