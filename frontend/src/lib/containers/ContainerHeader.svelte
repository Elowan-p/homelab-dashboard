<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ContainerDetailDto } from '@homelab/shared';
	import { formatUptime } from '#lib/ui/format.js';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import ContainerActions from './ContainerActions.svelte';

	let { container }: { container: ContainerDetailDto } = $props();

	const address = $derived(container.interfaces.flatMap((i) => i.addresses)[0]);
	const system = $derived(
		[container.config.osType, container.config.arch].filter(Boolean).join(' · ')
	);
</script>

<PageHeader title={container.name} parent={{ href: resolve('/conteneurs'), label: 'Conteneurs' }}>
	{#snippet badges()}
		{#if container.running}
			<span class="badge ok"><span class="dot"></span>En marche</span>
		{:else}
			<span class="badge"><span class="dot"></span>Arrêté</span>
		{/if}
		{#each container.config.tags as tag (tag)}<span class="pill">{tag}</span>{/each}
	{/snippet}
	{#snippet meta()}
		<span class="num">CT {container.id}</span>
		{#if container.running}
			<span>Démarré depuis {formatUptime(container.uptimeSeconds)}</span>
		{/if}
		{#if address}<span class="mono">{address}</span>{/if}
		{#if system}<span>{system}</span>{/if}
	{/snippet}
	{#snippet actions()}
		<ContainerActions id={container.id} name={container.name} running={container.running} />
	{/snippet}
</PageHeader>
