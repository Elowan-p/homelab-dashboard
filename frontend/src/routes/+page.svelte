<script lang="ts">
	import ContainerList from '#lib/components/ContainerList.svelte';
	import NodeCard from '#lib/components/NodeCard.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import StorageAlertBanner from '#lib/components/StorageAlertBanner.svelte';
	import StorageList from '#lib/components/StorageList.svelte';
	import UnavailablePanel from '#lib/components/UnavailablePanel.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const proxmox = $derived(data.proxmox);
</script>

<svelte:head>
	<title>{proxmox.online ? `${proxmox.data.name} · Homelab` : 'Homelab'}</title>
</svelte:head>

<PageHeader title="Vue d’ensemble" />

{#if proxmox.online}
	<StorageAlertBanner alerts={data.storageAlerts} />
	<NodeCard node={proxmox.data} cpuHistory={data.cpuHistory.node} />
	<div class="columns">
		<ContainerList containers={proxmox.data.containers} cpuHistory={data.cpuHistory.containers} />
		<StorageList storages={proxmox.data.storages} />
	</div>
{:else}
	<UnavailablePanel message={proxmox.error} />
{/if}

<style>
	.columns {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(16rem, 1fr);
		gap: var(--gap);
		align-items: start;
	}
	@media (max-width: 52rem) {
		.columns {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
