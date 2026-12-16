<script lang="ts">
	import ContainerList from '#lib/components/ContainerList.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import UnavailablePanel from '#lib/components/UnavailablePanel.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const proxmox = $derived(data.proxmox);
</script>

<svelte:head>
	<title>Conteneurs · Homelab</title>
</svelte:head>

<PageHeader kicker={proxmox.online ? `Nœud ${proxmox.data.name}` : undefined} title="Conteneurs" />

{#if proxmox.online}
	<ContainerList title="Tous les conteneurs" containers={proxmox.data.containers} />
{:else}
	<UnavailablePanel message={proxmox.error} />
{/if}
