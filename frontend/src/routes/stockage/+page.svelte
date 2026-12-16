<script lang="ts">
	import PageHeader from '#lib/components/PageHeader.svelte';
	import StorageList from '#lib/components/StorageList.svelte';
	import UnavailablePanel from '#lib/components/UnavailablePanel.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const proxmox = $derived(data.proxmox);
</script>

<svelte:head>
	<title>Stockage · Homelab</title>
</svelte:head>

<PageHeader kicker={proxmox.online ? `Nœud ${proxmox.data.name}` : undefined} title="Stockage" />

{#if proxmox.online}
	<StorageList title="Stockages Proxmox" storages={proxmox.data.storages} />
{:else}
	<UnavailablePanel message={proxmox.error} />
{/if}
