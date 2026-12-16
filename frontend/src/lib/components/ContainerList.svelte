<script lang="ts">
	import type { ContainerSummaryDto } from '#lib/types.js';
	import { formatBytes, formatPercent, formatUptime, usageRatio } from '#lib/format.js';
	import ContainerBadge from './ContainerBadge.svelte';
	import UsageBar from './UsageBar.svelte';

	let { containers }: { containers: ContainerSummaryDto[] } = $props();

	const runningCount = $derived(containers.filter((c) => c.running).length);
</script>

<section class="card" aria-labelledby="containers-title">
	<header>
		<h2 id="containers-title">Conteneurs</h2>
		{#if containers.length > 0}
			<p class="count">{runningCount} / {containers.length} en marche</p>
		{/if}
	</header>

	{#if containers.length === 0}
		<p class="empty">
			Aucun conteneur visible. Si le nœud en héberge, vérifiez que le token Proxmox a bien le rôle
			<code>PVEAuditor</code>.
		</p>
	{:else}
		<div class="scroll">
			<table>
				<thead>
					<tr>
						<th scope="col">Nom</th>
						<th scope="col" class="num">ID</th>
						<th scope="col">CPU</th>
						<th scope="col">Mémoire</th>
						<th scope="col" class="num">Uptime</th>
					</tr>
				</thead>
				<tbody>
					{#each containers as container (container.id)}
						<tr class={{ stopped: !container.running }}>
							<td class="name"><ContainerBadge {container} /></td>
							<td class="id num mono">{container.id}</td>
							{#if container.running}
								<td class="metric" data-label="CPU">
									<UsageBar
										compact
										label="CPU de {container.name}"
										ratio={container.cpuPercent / 100}
										detail={formatPercent(container.cpuPercent)}
									/>
								</td>
								<td class="metric" data-label="Mémoire">
									<UsageBar
										compact
										label="Mémoire de {container.name}"
										ratio={usageRatio(container.memory)}
										detail="{formatBytes(container.memory.usedBytes)} / {formatBytes(
											container.memory.totalBytes
										)}"
									/>
								</td>
								<td class="uptime num" data-label="Uptime">
									{formatUptime(container.uptimeSeconds)}
								</td>
							{:else}
								<td class="state muted" colspan="3">Arrêté</td>
							{/if}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</section>

<style>
	.card {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 1.25rem;
		display: grid;
		gap: 1rem;
		min-width: 0;
	}

	header {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 1rem;
	}
	h2 {
		font-size: 1.125rem;
	}
	.count {
		margin: 0;
		color: var(--muted);
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
	}

	.empty {
		margin: 0;
		color: var(--muted);
	}
	code {
		font-family: var(--mono);
		font-size: 0.875em;
	}

	.scroll {
		overflow-x: auto;
		margin-inline: -0.5rem;
	}

	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.875rem;
	}
	th {
		text-align: left;
		font-weight: 500;
		font-size: 0.75rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--muted);
		padding: 0 0.5rem 0.5rem;
		white-space: nowrap;
	}
	td {
		padding: 0.6rem 0.5rem;
		border-top: 1px solid var(--border);
		vertical-align: middle;
		white-space: nowrap;
	}
	td.name {
		max-width: 14rem;
	}
	td.metric {
		min-width: 9rem;
	}

	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.mono {
		font-family: var(--mono);
		color: var(--muted);
	}
	.muted {
		color: var(--muted);
	}
	tr.stopped td {
		background: color-mix(in srgb, var(--surface-2) 60%, transparent);
	}

	/* Petit écran : chaque ligne devient une carte empilée plutôt qu'un tableau à faire défiler */
	@media (max-width: 40rem) {
		.scroll {
			margin-inline: 0;
		}
		thead {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip: rect(0 0 0 0);
		}
		table,
		tbody {
			display: block;
		}
		tr {
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 0.45rem 0.75rem;
			padding: 0.75rem 0;
			border-top: 1px solid var(--border);
		}
		tr.stopped {
			background: none;
		}
		td,
		tr.stopped td {
			display: block;
			padding: 0;
			border: 0;
			background: none;
		}
		td.name {
			max-width: none;
		}
		td.metric,
		td.uptime,
		td.state {
			grid-column: 1 / -1;
		}
		td.metric,
		td.uptime {
			display: grid;
			grid-template-columns: 4.5rem minmax(0, 1fr);
			align-items: center;
			min-width: 0;
			text-align: left;
		}
		td[data-label]::before {
			content: attr(data-label);
			font-size: 0.75rem;
			color: var(--muted);
		}
	}
</style>
