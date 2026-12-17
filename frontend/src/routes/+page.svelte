<script lang="ts">
	import { resolve } from '$app/paths';
	import ContainerCard from '#lib/containers/ContainerCard.svelte';
	import Sparkline from '#lib/metrics/Sparkline.svelte';
	import StorageList from '#lib/storage/StorageList.svelte';
	import { formatBytes, formatPercent, formatUptime, usageRatio } from '#lib/ui/format.js';
	import Icon from '#lib/ui/Icon.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import StatTile from '#lib/ui/StatTile.svelte';
	import UnavailablePanel from '#lib/ui/UnavailablePanel.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const proxmox = $derived(data.proxmox);
</script>

<svelte:head>
	<title>{proxmox.online ? `${proxmox.data.name} · Homelab` : 'Homelab'}</title>
</svelte:head>

{#if proxmox.online}
	{@const node = proxmox.data}
	{@const running = node.containers.filter((c) => c.running).length}
	{@const activeStorages = node.storages.filter((s) => s.active)}
	{@const fullest = activeStorages
		.filter((s) => s.usage)
		.toSorted((a, b) => usageRatio(b.usage!) - usageRatio(a.usage!))[0]}

	<PageHeader title="Vue d’ensemble">
		{#snippet meta()}
			<span class="node">
				<span class="dot live" style:color="var(--ok)" aria-hidden="true"></span>
				Nœud <strong class="mono">{node.name}</strong>
			</span>
			<span>En ligne depuis {formatUptime(node.uptimeSeconds)}</span>
		{/snippet}
	</PageHeader>

	<div class="tiles">
		<StatTile
			label="Processeur"
			icon="cpu"
			value={formatPercent(node.cpuPercent)}
			ratio={node.cpuPercent / 100}
		>
			{#if data.cpuHistory.node}
				<div class="tile-spark">
					<Sparkline points={data.cpuHistory.node} label="CPU du nœud sur la dernière heure" />
				</div>
			{/if}
		</StatTile>
		<StatTile
			label="Mémoire"
			icon="memory"
			value={formatPercent(usageRatio(node.memory) * 100)}
			detail="{formatBytes(node.memory.usedBytes)} sur {formatBytes(node.memory.totalBytes)}"
			ratio={usageRatio(node.memory)}
		/>
		<StatTile
			label="Conteneurs"
			icon="box"
			value="{running} / {node.containers.length}"
			detail={running === node.containers.length
				? 'Tous en marche'
				: `${node.containers.length - running} arrêté${node.containers.length - running > 1 ? 's' : ''}`}
			href={resolve('/conteneurs')}
		/>
		<StatTile
			label="Stockage"
			icon="storage"
			value="{activeStorages.length} / {node.storages.length}"
			tone={data.storageAlerts.length > 0 ? 'critical' : undefined}
			detail={data.storageAlerts.length > 0
				? `${data.storageAlerts.length} en défaut`
				: fullest
					? `Le plus rempli : ${fullest.name} (${formatPercent(usageRatio(fullest.usage!) * 100)})`
					: 'Stockages actifs'}
			href={resolve('/stockage')}
		/>
	</div>

	<section class="section" aria-labelledby="ct-title">
		<div class="section-header">
			<h2 id="ct-title" class="section-title">Conteneurs</h2>
			<a class="btn btn-ghost btn-sm" href={resolve('/conteneurs')}>
				Gérer les conteneurs <Icon name="arrow-right" />
			</a>
		</div>
		{#if node.containers.length === 0}
			<div class="card empty">
				<Icon name="box" size="1.75rem" />
				<p>
					Aucun conteneur visible. Si le nœud en héberge, vérifiez que le token Proxmox a bien le
					rôle <code>PVEAuditor</code>.
				</p>
			</div>
		{:else}
			<div class="grid">
				{#each node.containers as container (container.id)}
					<ContainerCard {container} cpuHistory={data.cpuHistory.containers[container.id]} />
				{/each}
			</div>
		{/if}
	</section>

	<section class="section" aria-labelledby="storage-title">
		<div class="section-header">
			<h2 id="storage-title" class="section-title">Stockages</h2>
			<a class="btn btn-ghost btn-sm" href={resolve('/stockage')}>
				Détails et disques <Icon name="arrow-right" />
			</a>
		</div>
		<StorageList storages={node.storages} />
	</section>
{:else}
	<PageHeader title="Vue d’ensemble" />
	<UnavailablePanel message={proxmox.error} />
{/if}

<style>
	.node {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
	}
	.node strong {
		color: var(--text);
		font-weight: 600;
	}

	.tiles {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: var(--gap);
	}
	.tile-spark {
		--sparkline-height: 1.5rem;
		margin-top: var(--space-1);
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(16.5rem, 1fr));
		gap: var(--gap);
	}

	@media (max-width: 72rem) {
		.tiles {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 30rem) {
		.tiles {
			gap: var(--space-3);
		}
	}
</style>
