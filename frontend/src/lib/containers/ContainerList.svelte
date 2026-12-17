<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ContainerSummaryDto } from '@homelab/shared';
	import type { SparklinePoint } from '#lib/metrics/history.js';
	import Sparkline from '#lib/metrics/Sparkline.svelte';
	import { formatBytes, formatPercent, formatUptime, usageRatio } from '#lib/ui/format.js';
	import Icon from '#lib/ui/Icon.svelte';
	import UsageBar from '#lib/ui/UsageBar.svelte';
	import ContainerActions from './ContainerActions.svelte';

	interface Props {
		containers: ContainerSummaryDto[];
		cpuHistory?: Record<number, SparklinePoint[]>;
	}

	let { containers, cpuHistory }: Props = $props();

	type Filter = 'all' | 'running' | 'stopped';
	let filter = $state<Filter>('all');
	let query = $state('');

	const runningCount = $derived(containers.filter((c) => c.running).length);
	const filters = $derived<{ value: Filter; label: string; count: number }[]>([
		{ value: 'all', label: 'Tous', count: containers.length },
		{ value: 'running', label: 'En marche', count: runningCount },
		{ value: 'stopped', label: 'Arrêtés', count: containers.length - runningCount }
	]);

	const visible = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return containers.filter(
			(c) =>
				(filter === 'all' || c.running === (filter === 'running')) &&
				(!q || c.name.toLowerCase().includes(q) || String(c.id).includes(q))
		);
	});
</script>

<section class="card list" aria-labelledby="containers-title">
	<h2 id="containers-title" class="visually-hidden">Liste des conteneurs</h2>

	<div class="toolbar">
		<label class="search">
			<span class="visually-hidden">Rechercher un conteneur</span>
			<Icon name="search" />
			<input
				class="input"
				type="search"
				placeholder="Rechercher par nom ou ID…"
				autocomplete="off"
				bind:value={query}
			/>
		</label>
		<div class="segmented" role="group" aria-label="Filtrer par état">
			{#each filters as f (f.value)}
				<button type="button" aria-pressed={filter === f.value} onclick={() => (filter = f.value)}>
					{f.label} <span class="count">{f.count}</span>
				</button>
			{/each}
		</div>
	</div>

	{#if containers.length === 0}
		<div class="empty">
			<Icon name="box" size="1.75rem" />
			<p>
				Aucun conteneur visible. Si le nœud en héberge, vérifiez que le token Proxmox a bien le rôle
				<code>PVEAuditor</code>.
			</p>
		</div>
	{:else if visible.length === 0}
		<div class="empty">
			<Icon name="search" size="1.75rem" />
			<p>Aucun conteneur ne correspond à ce filtre.</p>
			<button
				type="button"
				class="btn btn-sm"
				onclick={() => {
					query = '';
					filter = 'all';
				}}
			>
				Réinitialiser
			</button>
		</div>
	{:else}
		<div class="scroll">
			<table>
				<thead>
					<tr>
						<th scope="col">Conteneur</th>
						<th scope="col">CPU</th>
						{#if cpuHistory}<th scope="col" class="trend-col">Dernière heure</th>{/if}
						<th scope="col">Mémoire</th>
						<th scope="col" class="right">Uptime</th>
						<th scope="col" class="right"><span class="visually-hidden">Actions</span></th>
					</tr>
				</thead>
				<tbody>
					{#each visible as container (container.id)}
						<tr class={{ stopped: !container.running }}>
							<th scope="row" class="name">
								<a href={resolve('/conteneurs/[id=integer]', { id: container.id })}>
									<span
										class={['dot', { live: container.running }]}
										style:color={container.running ? 'var(--ok)' : 'var(--faint)'}
										aria-hidden="true"
									></span>
									<span class="ct-name">{container.name}</span>
									<span class="ct-id num">{container.id}</span>
									<span class="visually-hidden">
										{container.running ? '(en marche)' : '(arrêté)'}
									</span>
								</a>
							</th>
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
									<td class="trend" data-label="1 h">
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
								<td class="uptime right num" data-label="Uptime">
									{formatUptime(container.uptimeSeconds)}
								</td>
							{:else}
								<td class="state" colspan={cpuHistory ? 4 : 3}>
									<span class="badge">Arrêté</span>
								</td>
							{/if}
							<td class="actions">
								<ContainerActions
									id={container.id}
									name={container.name}
									running={container.running}
									variant="compact"
								/>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</section>

<style>
	.list {
		padding: 0;
		gap: 0;
		overflow: hidden;
	}

	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		padding: var(--space-4);
		border-bottom: 1px solid var(--border);
	}
	.search {
		position: relative;
		flex: 1 1 16rem;
		max-width: 24rem;
		display: flex;
		align-items: center;
		color: var(--faint);
	}
	.search :global(svg) {
		position: absolute;
		left: var(--space-3);
		pointer-events: none;
	}
	.search input {
		padding-left: 2.25rem;
	}

	.scroll {
		overflow-x: auto;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--text-sm);
	}
	thead th {
		text-align: left;
		font-weight: 500;
		font-size: var(--text-xs);
		color: var(--faint);
		padding: var(--space-3) var(--space-4);
		white-space: nowrap;
		background: color-mix(in srgb, var(--surface-2) 50%, transparent);
		border-bottom: 1px solid var(--border);
	}
	tbody th,
	td {
		padding: var(--space-3) var(--space-4);
		vertical-align: middle;
		white-space: nowrap;
		text-align: left;
		font-weight: 400;
	}
	tbody tr + tr > * {
		border-top: 1px solid var(--border);
	}
	tbody tr {
		transition: background-color 0.12s ease;
	}
	tbody tr:hover {
		background: color-mix(in srgb, var(--surface-2) 60%, transparent);
	}
	.right {
		text-align: right;
	}

	.name a {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		color: var(--text);
		text-decoration: none;
		min-width: 0;
	}
	.name a:hover .ct-name {
		color: var(--accent);
	}
	.ct-name {
		font-weight: 600;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.ct-id {
		font-size: var(--text-xs);
		color: var(--faint);
	}
	.stopped .ct-name {
		color: var(--muted);
	}
	td.metric {
		min-width: 10rem;
	}
	.trend-col,
	td.trend {
		width: 7rem;
		min-width: 6rem;
	}
	td.trend {
		--sparkline-height: 1.5rem;
	}
	.uptime {
		color: var(--muted);
	}
	td.actions {
		width: 1%;
		text-align: right;
	}
	td.actions :global(form) {
		justify-content: flex-end;
	}

	@media (max-width: 48rem) {
		.search {
			max-width: none;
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
		tbody tr {
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			gap: var(--space-2) var(--space-3);
			padding: var(--space-3) var(--space-4);
		}
		tbody tr + tr {
			border-top: 1px solid var(--border);
		}
		tbody tr + tr > * {
			border-top: 0;
		}
		tbody th,
		td {
			display: block;
			padding: 0;
		}
		td.actions {
			grid-row: 1;
			grid-column: 2;
			width: auto;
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
			color: var(--faint);
		}
	}
</style>
