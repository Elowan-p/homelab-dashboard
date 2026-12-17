<script lang="ts">
	import type { ContainerDetailDto } from '@homelab/shared';
	import { formatBytes, formatPercent, usageRatio } from '#lib/ui/format.js';
	import UsageBar from '#lib/ui/UsageBar.svelte';

	let { container }: { container: ContainerDetailDto } = $props();

	const cores = $derived(container.config.cores);
	const coresLabel = $derived(
		cores === null ? 'tous les cœurs' : `${cores} cœur${cores > 1 ? 's' : ''}`
	);
	const usage = (u: { usedBytes: number; totalBytes: number }) =>
		`${formatBytes(u.usedBytes)} / ${formatBytes(u.totalBytes)}`;
</script>

<section class="card" aria-labelledby="resources-title">
	<h2 id="resources-title" class="card-title">Ressources</h2>

	{#if container.running}
		<div class="meters">
			<UsageBar
				label="Processeur"
				ratio={container.cpuPercent / 100}
				detail="{formatPercent(container.cpuPercent)} · {coresLabel}"
			/>
			<UsageBar
				label="Mémoire"
				ratio={usageRatio(container.memory)}
				detail={usage(container.memory)}
			/>
			{#if container.swap.totalBytes > 0}
				<UsageBar label="Swap" ratio={usageRatio(container.swap)} detail={usage(container.swap)} />
			{/if}
			<UsageBar
				label="Disque racine"
				ratio={usageRatio(container.disk)}
				detail={usage(container.disk)}
			/>
		</div>
	{:else}
		<p class="muted note">Conteneur arrêté : seules les ressources allouées sont connues.</p>
		<dl>
			<dt>Processeur</dt>
			<dd>{coresLabel}</dd>
			<dt>Mémoire</dt>
			<dd>{formatBytes(container.memory.totalBytes)}</dd>
			<dt>Swap</dt>
			<dd>{container.swap.totalBytes > 0 ? formatBytes(container.swap.totalBytes) : 'Aucun'}</dd>
			<dt>Disque racine</dt>
			<dd>{formatBytes(container.disk.totalBytes)}</dd>
		</dl>
	{/if}
</section>

<style>
	.meters {
		display: grid;
		gap: var(--space-4);
	}
	.note {
		font-size: var(--text-sm);
	}
	dl {
		margin: 0;
		display: grid;
		grid-template-columns: auto 1fr;
		gap: var(--space-2) var(--space-4);
		font-size: var(--text-sm);
	}
	dt {
		color: var(--muted);
	}
	dd {
		margin: 0;
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
</style>
