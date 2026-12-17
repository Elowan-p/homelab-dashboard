<script lang="ts">
	import { formatBytes } from '#lib/ui/format.js';
	import type { ContainerConfigDto } from '@homelab/shared';
	import ContainerConfigForm from './ContainerConfigForm.svelte';

	let { name, config }: { name: string; config: ContainerConfigDto } = $props();

	let editing = $state(false);
	const MB = 1024 ** 2;

	const system = $derived([config.osType, config.arch].filter(Boolean).join(' · ') || '—');
	const dns = $derived([config.nameserver, config.searchDomain].filter(Boolean).join(' · '));
</script>

<section class="card" aria-labelledby="config-title">
	<header>
		<h2 id="config-title" class="card-title">Configuration</h2>
		{#if !editing}
			<button type="button" onclick={() => (editing = true)}>Modifier</button>
		{/if}
	</header>

	{#if editing}
		<ContainerConfigForm {name} {config} onclose={() => (editing = false)} />
	{:else}
		<dl>
			<dt>Nom d’hôte</dt>
			<dd class="mono">{config.hostname ?? '—'}</dd>

			<dt>Système</dt>
			<dd>{system}</dd>

			<dt>Cœurs</dt>
			<dd>{config.cores ?? 'Tous ceux de l’hôte'}</dd>

			<dt>Mémoire</dt>
			<dd>{formatBytes(config.memoryMb * MB)}</dd>

			<dt>Swap</dt>
			<dd>{config.swapMb > 0 ? formatBytes(config.swapMb * MB) : 'Aucun'}</dd>

			<dt>Type</dt>
			<dd>{config.unprivileged ? 'Non privilégié' : 'Privilégié'}</dd>

			<dt>Démarrage auto</dt>
			<dd>{config.onBoot ? 'Oui' : 'Non'}</dd>

			<dt>Options</dt>
			<dd>
				{#if config.features.length > 0}
					<span class="pills">
						{#each config.features as feature (feature)}<span class="pill mono">
								{feature}
							</span>{/each}
					</span>
				{:else}
					—
				{/if}
			</dd>

			{#if config.tags.length > 0}
				<dt>Tags</dt>
				<dd>
					<span class="pills">
						{#each config.tags as tag (tag)}<span class="pill">{tag}</span>{/each}
					</span>
				</dd>
			{/if}

			{#if dns}
				<dt>DNS</dt>
				<dd class="mono">{dns}</dd>
			{/if}
		</dl>

		{#if config.description}
			<div class="description">
				<h3 class="kicker">Notes</h3>
				<p>{config.description}</p>
			</div>
		{/if}
	{/if}
</section>

<style>
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
	}
	header button {
		padding: var(--space-1) var(--space-3);
		border-radius: var(--radius-sm);
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--text);
		font-size: var(--text-sm);
		cursor: pointer;
	}
	header button:hover {
		background: var(--surface-2);
	}
	dl {
		margin: 0;
		display: grid;
		grid-template-columns: 8rem minmax(0, 1fr);
		gap: var(--space-2) var(--space-3);
		font-size: var(--text-sm);
	}
	dt {
		color: var(--muted);
	}
	dd {
		margin: 0;
		overflow-wrap: anywhere;
	}
	.pills {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1);
	}
	.description {
		display: grid;
		gap: var(--space-1);
		padding-top: var(--space-3);
		border-top: 1px solid var(--border);
	}
	.description p {
		font-size: var(--text-sm);
		white-space: pre-line;
	}
</style>
