<script lang="ts">
	import { resolve } from '$app/paths';
	import ContainerConfigCard from '#lib/containers/ContainerConfigCard.svelte';
	import ContainerHeader from '#lib/containers/ContainerHeader.svelte';
	import ContainerHistory from '#lib/containers/ContainerHistory.svelte';
	import ContainerResources from '#lib/containers/ContainerResources.svelte';
	import MountPointList from '#lib/containers/MountPointList.svelte';
	import NetworkInterfaceList from '#lib/containers/NetworkInterfaceList.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import UnavailablePanel from '#lib/ui/UnavailablePanel.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const container = $derived(data.container);
</script>

<svelte:head>
	<title>{container.online ? container.data.name : `Conteneur ${data.id}`} · Homelab</title>
</svelte:head>

{#if container.online}
	<ContainerHeader container={container.data} />

	<ContainerHistory
		id={data.id}
		metrics={data.metrics}
		timeframe={data.timeframe}
		fetchedAt={Date.parse(data.fetchedAt)}
	/>

	<div class="grid">
		<div class="column">
			<ContainerResources container={container.data} />
			<NetworkInterfaceList container={container.data} />
		</div>
		<div class="column">
			<MountPointList mountPoints={container.data.mountPoints} />
			<ContainerConfigCard name={container.data.name} config={container.data.config} />
		</div>
	</div>
{:else}
	<PageHeader kicker="Conteneur {data.id}" title="Conteneur {data.id}">
		{#snippet back()}
			<a href={resolve('/conteneurs')}>← Conteneurs</a>
		{/snippet}
	</PageHeader>
	<UnavailablePanel message={container.error} />
{/if}

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--gap);
		align-items: start;
	}
	.column {
		display: grid;
		gap: var(--gap);
		min-width: 0;
	}
	@media (max-width: 52rem) {
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
