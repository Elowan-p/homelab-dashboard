<script lang="ts">
	import DiskList from '#lib/components/DiskList.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import StorageDetailList from '#lib/components/StorageDetailList.svelte';
	import UnavailablePanel from '#lib/components/UnavailablePanel.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Stockage · Homelab</title>
</svelte:head>

<PageHeader title="Stockage" />

{#if data.storages.online}
	<StorageDetailList storages={data.storages.data} />
{:else}
	<UnavailablePanel title="Stockages indisponibles" message={data.storages.error} />
{/if}

{#if data.disks.online}
	<DiskList disks={data.disks.data} />
{:else}
	<UnavailablePanel title="Disques indisponibles" message={data.disks.error} />
{/if}
