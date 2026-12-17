<script lang="ts">
	import DiskList from '#lib/storage/DiskList.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import StorageDetailList from '#lib/storage/StorageDetailList.svelte';
	import UnavailablePanel from '#lib/ui/UnavailablePanel.svelte';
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
