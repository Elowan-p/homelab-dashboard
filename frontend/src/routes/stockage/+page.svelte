<script lang="ts">
	import DiskList from '#lib/storage/DiskList.svelte';
	import StorageDetailList from '#lib/storage/StorageDetailList.svelte';
	import { storageProblem } from '#lib/storage/storage.js';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import StatTile from '#lib/ui/StatTile.svelte';
	import UnavailablePanel from '#lib/ui/UnavailablePanel.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const storages = $derived(data.storages.online ? data.storages.data : []);
	const disks = $derived(data.disks.online ? data.disks.data : []);
	const enabled = $derived(storages.filter((s) => s.enabled));
	const working = $derived(enabled.filter((s) => storageProblem(s) === null));
	const failing = $derived(enabled.length - working.length);
	const smartWarnings = $derived(disks.filter((d) => d.health === 'warning').length);
	const smartUnknown = $derived(disks.filter((d) => d.health === 'unknown').length);
</script>

<svelte:head>
	<title>Stockage · Homelab</title>
</svelte:head>

<PageHeader
	title="Stockage"
	description="Stockages déclarés dans Proxmox et disques physiques du nœud"
/>

{#if data.storages.online || data.disks.online}
	<div class="tiles">
		{#if data.storages.online}
			<StatTile
				label="Stockages"
				icon="database"
				value="{working.length} / {enabled.length}"
				detail={failing > 0
					? `${failing} en défaut`
					: `Tous fonctionnels${storages.length > enabled.length ? ` · ${storages.length - enabled.length} désactivé(s)` : ''}`}
				tone={failing > 0 ? 'critical' : 'ok'}
			/>
		{/if}
		{#if data.disks.online}
			<StatTile
				label="Disques physiques"
				icon="disk"
				value={String(disks.length)}
				detail={['ssd', 'hdd', 'usb']
					.map((kind) => [kind, disks.filter((d) => d.kind === kind).length] as const)
					.filter(([, n]) => n > 0)
					.map(([kind, n]) => `${n} ${kind.toUpperCase()}`)
					.join(' · ') || 'Aucun disque'}
			/>
			<StatTile
				label="Santé SMART"
				icon={smartWarnings > 0 ? 'alert' : 'circle-check'}
				value={smartWarnings > 0 ? `${smartWarnings} en alerte` : 'Bonne'}
				detail={smartUnknown > 0
					? `${smartUnknown} disque${smartUnknown > 1 ? 's' : ''} sans données SMART`
					: 'Tous les disques testés'}
				tone={smartWarnings > 0 ? 'warn' : 'ok'}
			/>
		{/if}
	</div>
{/if}

<section class="section" aria-labelledby="storages-title">
	<div class="section-header">
		<h2 id="storages-title" class="section-title">Stockages Proxmox</h2>
	</div>
	{#if data.storages.online}
		<StorageDetailList storages={data.storages.data} />
	{:else}
		<UnavailablePanel title="Stockages indisponibles" message={data.storages.error} />
	{/if}
</section>

<section class="section" aria-labelledby="disks-title">
	<div class="section-header">
		<h2 id="disks-title" class="section-title">Disques physiques</h2>
	</div>
	{#if data.disks.online}
		<DiskList disks={data.disks.data} />
	{:else}
		<UnavailablePanel title="Disques indisponibles" message={data.disks.error} />
	{/if}
</section>

<style>
	.tiles {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
		gap: var(--gap);
	}
</style>
