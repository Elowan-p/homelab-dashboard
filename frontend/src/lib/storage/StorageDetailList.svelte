<script lang="ts">
	import type { StorageDetailDto } from '@homelab/shared';
	import { formatBytes, formatPercent, usageLevel, usageRatio } from '#lib/ui/format.js';
	import Icon from '#lib/ui/Icon.svelte';
	import { contentLabel, STORAGE_PROBLEM_LABELS, storageProblem } from './storage.js';
	import RemountButton from './RemountButton.svelte';

	let { storages }: { storages: StorageDetailDto[] } = $props();
</script>

{#if storages.length === 0}
	<div class="card empty">
		<Icon name="storage" size="1.75rem" />
		<p>Aucun stockage visible.</p>
	</div>
{:else}
	<ul class="storages">
		{#each storages as storage (storage.name)}
			{@const problem = storageProblem(storage)}
			{@const ratio = storage.usage ? usageRatio(storage.usage) : 0}
			<li
				class={[
					'item',
					problem === null ? usageLevel(ratio) : problem === 'disabled' ? 'disabled' : 'alert'
				]}
			>
				<div class="head">
					<span class="icon" aria-hidden="true">
						<Icon name={storage.path ? 'folder' : 'database'} />
					</span>
					<div class="title">
						<span class="name mono">{storage.name}</span>
						{#if storage.path}<span class="path mono">{storage.path}</span>{/if}
					</div>
					{#if problem}
						<span class={['badge', { critical: problem !== 'disabled' }]}>
							{STORAGE_PROBLEM_LABELS[problem]}
						</span>
					{:else}
						<span class="badge ok"><span class="dot"></span>Actif</span>
					{/if}
				</div>

				{#if problem === null && storage.usage}
					<div class="usage">
						<span class="percent num">{formatPercent(ratio * 100)}</span>
						<span class="muted num">
							{formatBytes(storage.usage.usedBytes)} utilisés sur {formatBytes(
								storage.usage.totalBytes
							)}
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
				{:else if problem === null}
					<p class="note muted">Pas de données d’occupation</p>
				{:else if problem === 'unmounted'}
					<p class="note">
						Rien n’est monté sur ce dossier : les conteneurs qui l’utilisent voient un dossier vide.
					</p>
				{:else if problem === 'unreachable'}
					<p class="note">Proxmox n’arrive pas à accéder à ce stockage.</p>
				{:else}
					<p class="note muted">Désactivé dans Proxmox.</p>
				{/if}

				<div class="foot">
					<span class="tags">
						<span class="pill">{storage.type}</span>
						{#if storage.isMountpoint}<span class="pill">point de montage</span>{/if}
						{#each storage.content as content (content)}
							<span class="pill">{contentLabel(content)}</span>
						{/each}
					</span>
					{#if storage.remountable}
						<RemountButton name={storage.name} path={storage.path} />
					{/if}
				</div>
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
		grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr));
		gap: var(--gap);
	}
	.item {
		--level: var(--ok);
		display: grid;
		gap: var(--space-3);
		align-content: start;
		padding: var(--space-4) var(--space-5);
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
	.item.alert {
		border-color: color-mix(in srgb, var(--critical) 45%, var(--border));
		background: color-mix(in srgb, var(--critical) 5%, var(--surface));
	}
	.item.disabled {
		background: color-mix(in srgb, var(--surface) 55%, var(--bg));
		box-shadow: none;
	}
	.item.disabled .name {
		color: var(--muted);
	}

	.head {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		min-width: 0;
	}
	.icon {
		display: grid;
		place-items: center;
		flex: none;
		width: 2.25rem;
		height: 2.25rem;
		border-radius: 10px;
		background: var(--surface-2);
		color: var(--muted);
	}
	.alert .icon {
		color: var(--critical);
		background: color-mix(in srgb, var(--critical) 14%, transparent);
	}
	.title {
		flex: 1;
		display: grid;
		min-width: 0;
	}
	.name {
		font-weight: 600;
	}
	.path {
		font-size: var(--text-xs);
		color: var(--faint);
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
		font-size: var(--text-xl);
		font-weight: 650;
		color: var(--level);
	}
	.track {
		height: 0.375rem;
		border-radius: var(--radius-pill);
		background: var(--track);
		overflow: hidden;
	}
	.fill {
		height: 100%;
		border-radius: inherit;
		background: var(--level);
	}
	.note {
		font-size: var(--text-sm);
	}

	.foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-2);
		padding-top: var(--space-3);
		border-top: 1px solid var(--border);
	}
	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1);
	}
</style>
