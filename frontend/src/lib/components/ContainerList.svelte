<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ContainerSummaryDto, SparklinePointDto } from '#lib/types.js';
	import { formatBytes, formatPercent, formatUptime, usageRatio } from '#lib/format.js';
	import ContainerBadge from './ContainerBadge.svelte';
	import Sparkline from './Sparkline.svelte';
	import UsageBar from './UsageBar.svelte';

	interface Props {
		containers: ContainerSummaryDto[];
		title?: string;
		/** CPU de la dernière heure par id : ajoute une colonne de courbes ; un id absent reste sans courbe */
		cpuHistory?: Record<number, SparklinePointDto[]>;
	}

	let { containers, title = 'Conteneurs', cpuHistory }: Props = $props();

	const runningCount = $derived(containers.filter((c) => c.running).length);
	// Les cellules CPU, (courbe,) mémoire et uptime d'un conteneur arrêté sont fusionnées
	const stoppedColspan = $derived(cpuHistory ? 4 : 3);
</script>

<section class="card" aria-labelledby="containers-title">
	<header>
		<h2 id="containers-title" class="card-title">{title}</h2>
		{#if containers.length > 0}
			<p class="count muted">{runningCount} / {containers.length} en marche</p>
		{/if}
	</header>

	{#if containers.length === 0}
		<p class="muted">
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
						{#if cpuHistory}
							<th scope="col">CPU sur 1 h</th>
						{/if}
						<th scope="col">Mémoire</th>
						<th scope="col" class="num">Uptime</th>
					</tr>
				</thead>
				<tbody>
					{#each containers as container (container.id)}
						<tr class={{ stopped: !container.running }}>
							<td class="name">
								<a href={resolve('/conteneurs/[id=integer]', { id: container.id })}>
									<ContainerBadge {container} />
								</a>
							</td>
							<td class="id num mono muted">{container.id}</td>
							{#if container.running}
								<td class="metric" data-label="CPU">
									<UsageBar
										compact
										label="CPU de {container.name}"
										ratio={container.cpuPercent / 100}
										detail={formatPercent(container.cpuPercent)}
									/>
								</td>
								{#if cpuHistory}
									<td class="trend" data-label="CPU sur 1 h">
										{#if cpuHistory[container.id]}
											<Sparkline
												points={cpuHistory[container.id]}
												label="CPU de {container.name} sur la dernière heure"
											/>
										{/if}
									</td>
								{/if}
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
								<td class="state muted" colspan={stoppedColspan}>Arrêté</td>
							{/if}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</section>

<style>
	header {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: var(--space-4);
	}
	.count {
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}

	.scroll {
		overflow-x: auto;
		margin-inline: calc(-1 * var(--space-2));
	}

	table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--text-sm);
	}
	th {
		text-align: left;
		font-weight: 500;
		font-size: var(--text-xs);
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--muted);
		padding: 0 var(--space-2) var(--space-2);
		white-space: nowrap;
	}
	td {
		padding: var(--space-2) var(--space-2);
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
	td.trend {
		width: 6rem;
		min-width: 5rem;
	}

	/* Le nom ouvre la fiche du conteneur */
	td.name a {
		display: flex;
		min-width: 0;
		color: inherit;
		text-decoration: none;
		border-radius: var(--radius-sm);
	}
	td.name a:hover :global(.name) {
		color: var(--accent);
		text-decoration: underline;
	}

	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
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
			gap: var(--space-2) var(--space-3);
			padding: var(--space-3) 0;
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
		td.trend,
		td.uptime,
		td.state {
			grid-column: 1 / -1;
		}
		td.trend {
			width: auto;
		}
		td.metric,
		td.trend,
		td.uptime {
			display: grid;
			grid-template-columns: 4.5rem minmax(0, 1fr);
			align-items: center;
			min-width: 0;
			text-align: left;
		}
		td[data-label]::before {
			content: attr(data-label);
			font-size: var(--text-xs);
			color: var(--muted);
		}
	}
</style>
