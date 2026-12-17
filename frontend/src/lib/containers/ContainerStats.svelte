<script lang="ts">
	import type { ContainerDetailDto } from '@homelab/shared';
	import { formatBytes, formatPercent, usageRatio } from '#lib/ui/format.js';
	import StatTile from '#lib/ui/StatTile.svelte';

	let { container }: { container: ContainerDetailDto } = $props();

	const cores = $derived(container.config.cores);
	const coresLabel = $derived(
		cores === null
			? 'Tous les cœurs de l’hôte'
			: `${cores} cœur${cores > 1 ? 's' : ''} alloué${cores > 1 ? 's' : ''}`
	);
	const of = (u: { usedBytes: number; totalBytes: number }) =>
		`${formatBytes(u.usedBytes)} sur ${formatBytes(u.totalBytes)}`;
</script>

<div class="stats">
	{#if container.running}
		<StatTile
			label="Processeur"
			icon="cpu"
			value={formatPercent(container.cpuPercent)}
			detail={coresLabel}
			ratio={container.cpuPercent / 100}
		/>
		<StatTile
			label="Mémoire"
			icon="memory"
			value={formatBytes(container.memory.usedBytes)}
			detail={container.swap.totalBytes > 0
				? `sur ${formatBytes(container.memory.totalBytes)} · swap ${formatBytes(container.swap.usedBytes)}`
				: `sur ${formatBytes(container.memory.totalBytes)}`}
			ratio={usageRatio(container.memory)}
		/>
		<StatTile
			label="Disque racine"
			icon="storage"
			value={formatPercent(usageRatio(container.disk) * 100)}
			detail={of(container.disk)}
			ratio={usageRatio(container.disk)}
		/>
		<StatTile
			label="Réseau"
			icon="network"
			value="↓ {formatBytes(container.network.inBytes)}"
			detail="↑ {formatBytes(container.network.outBytes)} envoyés depuis le démarrage"
		/>
	{:else}
		<StatTile label="Processeur" icon="cpu" tone="muted" value="—" detail={coresLabel} />
		<StatTile
			label="Mémoire"
			icon="memory"
			tone="muted"
			value={formatBytes(container.memory.totalBytes)}
			detail={container.swap.totalBytes > 0
				? `allouée · swap ${formatBytes(container.swap.totalBytes)}`
				: 'allouée · sans swap'}
		/>
		<StatTile
			label="Disque racine"
			icon="storage"
			tone="muted"
			value={formatBytes(container.disk.totalBytes)}
			detail="alloué"
		/>
		<StatTile label="Réseau" icon="network" tone="muted" value="—" detail="Conteneur arrêté" />
	{/if}
</div>

<style>
	.stats {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: var(--gap);
	}
	@media (max-width: 72rem) {
		.stats {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 30rem) {
		.stats {
			gap: var(--space-3);
		}
	}
</style>
