<script lang="ts">
	import ContainerList from '#lib/containers/ContainerList.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import UnavailablePanel from '#lib/ui/UnavailablePanel.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const proxmox = $derived(data.proxmox);
	const running = $derived(proxmox.online ? proxmox.data.containers.filter((c) => c.running) : []);
</script>

<svelte:head>
	<title>Conteneurs · Homelab</title>
</svelte:head>

<PageHeader
	title="Conteneurs"
	description={proxmox.online
		? `${running.length} en marche sur ${proxmox.data.containers.length} · nœud ${proxmox.data.name}`
		: undefined}
/>

{#if proxmox.online}
	<ContainerList containers={proxmox.data.containers} cpuHistory={data.cpuHistory.containers} />
{:else}
	<UnavailablePanel message={proxmox.error} />
{/if}
