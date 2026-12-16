<script lang="ts">
	import type { NodeHeaderDto } from '#lib/types.js';
	import { formatBytes, formatPercent, formatUptime, usageRatio } from '#lib/format.js';
	import UsageBar from './UsageBar.svelte';

	let { node }: { node: NodeHeaderDto } = $props();
</script>

<section class="card" aria-labelledby="node-title">
	<header>
		<div>
			<p class="kicker">Nœud Proxmox</p>
			<h2 id="node-title">{node.name}</h2>
		</div>
		<p class="uptime">
			<span class="muted">En ligne depuis</span>
			{formatUptime(node.uptimeSeconds)}
		</p>
	</header>

	<div class="meters">
		<UsageBar
			label="Processeur"
			ratio={node.cpuPercent / 100}
			detail={formatPercent(node.cpuPercent)}
		/>
		<UsageBar
			label="Mémoire"
			ratio={usageRatio(node.memory)}
			detail="{formatBytes(node.memory.usedBytes)} / {formatBytes(node.memory.totalBytes)}"
		/>
	</div>
</section>

<style>
	.card {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 1.25rem;
		display: grid;
		gap: 1.25rem;
	}

	header {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: flex-end;
		gap: 0.5rem 1rem;
	}

	.kicker {
		margin: 0 0 0.2rem;
		font-size: 0.75rem;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--muted);
	}

	h2 {
		font-size: 1.5rem;
		font-family: var(--mono);
	}

	.uptime {
		margin: 0;
		font-variant-numeric: tabular-nums;
	}
	.muted {
		color: var(--muted);
	}

	.meters {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
		gap: 1rem 2rem;
	}
</style>
