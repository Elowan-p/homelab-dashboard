<script lang="ts">
	import { formatBytes } from '#lib/ui/format.js';
	import Icon from '#lib/ui/Icon.svelte';
	import type { ContainerConfigDto } from '@homelab/shared';
	import ContainerConfigForm from './ContainerConfigForm.svelte';

	let { name, config }: { name: string; config: ContainerConfigDto } = $props();

	let editing = $state(false);
	const MB = 1024 ** 2;

	const system = $derived([config.osType, config.arch].filter(Boolean).join(' · ') || '—');
	const dns = $derived([config.nameserver, config.searchDomain].filter(Boolean).join(' · '));
</script>

<section class={['card', { editing }]} aria-labelledby="config-title">
	<header class="card-header">
		<h2 id="config-title" class="card-title"><Icon name="settings" /> Configuration</h2>
		{#if !editing}
			<button type="button" class="btn btn-sm" onclick={() => (editing = true)}>
				<Icon name="edit" /> Modifier
			</button>
		{/if}
	</header>

	{#if editing}
		<ContainerConfigForm {name} {config} onclose={() => (editing = false)} />
	{:else}
		<dl class="props">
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

			<dt>Démarrage auto</dt>
			<dd>
				{#if config.onBoot}
					<span class="badge ok">Avec l’hôte</span>
				{:else}
					<span class="badge">Manuel</span>
				{/if}
			</dd>

			<dt>Type</dt>
			<dd>{config.unprivileged ? 'Non privilégié' : 'Privilégié'}</dd>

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
	.editing {
		border-color: color-mix(in srgb, var(--accent) 45%, var(--border));
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 12%, transparent);
	}
	.pills {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1);
	}
	.description {
		display: grid;
		gap: var(--space-2);
		padding: var(--space-3) var(--space-4);
		border-radius: var(--radius);
		background: var(--surface-2);
		border: 1px solid var(--border);
	}
	.description p {
		font-size: var(--text-sm);
		white-space: pre-line;
		overflow-wrap: anywhere;
	}
</style>
