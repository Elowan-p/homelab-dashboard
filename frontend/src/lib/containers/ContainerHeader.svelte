<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ContainerDetailDto } from '@homelab/shared';
	import { formatUptime } from '#lib/ui/format.js';
	import ContainerActions from './ContainerActions.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';

	let {
		container
	}: { container: Pick<ContainerDetailDto, 'id' | 'name' | 'running' | 'uptimeSeconds'> } =
		$props();
</script>

<PageHeader kicker="Conteneur {container.id}" title={container.name}>
	{#snippet back()}
		<a href={resolve('/conteneurs')}>← Conteneurs</a>
	{/snippet}
	{#snippet aside()}
		<span class={['state', { running: container.running }]}>
			<span class="dot" aria-hidden="true"></span>
			{container.running ? 'En marche' : 'Arrêté'}
		</span>
		{#if container.running}
			<span class="muted uptime">depuis {formatUptime(container.uptimeSeconds)}</span>
		{/if}
		<ContainerActions name={container.name} running={container.running} />
	{/snippet}
</PageHeader>

<style>
	.state {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		font-size: var(--text-sm);
		font-weight: 500;
		padding: var(--space-1) var(--space-3);
		border-radius: var(--radius-pill);
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--muted);
	}
	.state.running {
		color: var(--ok);
		border-color: color-mix(in srgb, var(--ok) 45%, var(--border));
	}
	.dot {
		width: var(--space-2);
		height: var(--space-2);
		border-radius: 50%;
		background: currentColor;
	}
	.uptime {
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}
</style>
