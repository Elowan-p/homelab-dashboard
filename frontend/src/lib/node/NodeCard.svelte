<script lang="ts">
	import type { NodeOverviewDto } from '@homelab/shared';
	import type { SparklinePoint } from '#lib/metrics/history.js';
	import { formatBytes, formatPercent, formatUptime, usageRatio } from '#lib/ui/format.js';
	import Sparkline from '#lib/metrics/Sparkline.svelte';
	import UsageBar from '#lib/ui/UsageBar.svelte';

	interface Props {
		node: Omit<NodeOverviewDto, 'containers' | 'storages'>;
		cpuHistory?: SparklinePoint[] | null;
	}

	let { node, cpuHistory = null }: Props = $props();
</script>

<section class="card" aria-labelledby="node-title">
	<header>
		<div>
			<p class="kicker">Nœud Proxmox</p>
			<h2 id="node-title" class="mono">{node.name}</h2>
		</div>
		<p class="uptime">
			<span class="muted">En ligne depuis</span>
			{formatUptime(node.uptimeSeconds)}
		</p>
	</header>

	<div class="meters">
		<div class="cpu">
			<UsageBar
				label="Processeur"
				ratio={node.cpuPercent / 100}
				detail={formatPercent(node.cpuPercent)}
			/>
			{#if cpuHistory}
				<Sparkline points={cpuHistory} label="CPU du nœud sur la dernière heure" />
			{/if}
		</div>
		<UsageBar
			label="Mémoire"
			ratio={usageRatio(node.memory)}
			detail="{formatBytes(node.memory.usedBytes)} / {formatBytes(node.memory.totalBytes)}"
		/>
	</div>
</section>

<style>
	.card {
		gap: var(--space-5);
	}

	header {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: flex-end;
		gap: var(--space-2) var(--space-4);
	}
	.kicker {
		margin-bottom: var(--space-1);
	}
	h2 {
		font-size: var(--text-xl);
	}
	.uptime {
		font-variant-numeric: tabular-nums;
	}

	.meters {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
		gap: var(--space-4) var(--space-8);
		align-items: start;
	}
	.cpu {
		display: grid;
		gap: var(--space-2);
		--sparkline-height: 2rem;
	}
</style>
