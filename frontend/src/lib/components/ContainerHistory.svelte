<script lang="ts">
	import { resolve } from '$app/paths';
	import { navigating, page } from '$app/state';
	import type { MetricPointDto, MetricsTimeframe, ServiceStatusDto } from '#lib/types.js';
	import { formatBytes, formatPercent, formatRate } from '#lib/format.js';
	import { niceBytesCeiling, niceCeiling, PERIOD_PARAM, PERIODS } from '#lib/metrics.js';
	import MetricChart from './MetricChart.svelte';

	interface Props {
		/** Id du conteneur, pour les liens du sélecteur de période */
		id: number;
		metrics: ServiceStatusDto<MetricPointDto[]>;
		timeframe: MetricsTimeframe;
		/** Heure du chargement (ms) : le bord droit des graphiques */
		fetchedAt: number;
	}

	let { id, metrics, timeframe, fetchedAt }: Props = $props();

	const period = $derived(PERIODS.find((p) => p.timeframe === timeframe) ?? PERIODS[0]);

	const all = $derived(metrics.online ? metrics.data : []);
	// Une horloge Proxmox en avance ne doit pas faire sortir les derniers points du cadre
	const end = $derived(Math.max(fetchedAt, all.at(-1)?.time ?? 0));
	const start = $derived(end - period.durationMs);
	// Proxmox renvoie un peu plus que la période (70 intervalles) : on s'en tient à la période affichée
	const points = $derived(all.filter((p) => p.time >= start));

	const times = $derived(points.map((p) => p.time));
	const cpu = $derived(points.map((p) => p.cpuPercent));
	const memUsed = $derived(points.map((p) => p.memory.usedBytes));
	const netIn = $derived(points.map((p) => p.netInBytesPerSecond));
	const netOut = $derived(points.map((p) => p.netOutBytesPerSecond));

	// Axe CPU resserré sur la charge réelle (un conteneur passe souvent sa vie sous 5 %), sans dépasser 100 %
	const cpuMax = $derived(Math.min(100, niceCeiling(Math.max(1, ...cpu))));
	// Axe mémoire jusqu'à la mémoire allouée : la marge restante se lit d'un coup d'œil
	const memTotal = $derived(Math.max(0, ...points.map((p) => p.memory.totalBytes)));
	const memMax = $derived(memTotal > 0 ? memTotal : niceBytesCeiling(Math.max(0, ...memUsed)));
	const netMax = $derived(niceBytesCeiling(Math.max(1024, ...netIn, ...netOut)));

	// Changement de période en cours : les graphiques restent en place, estompés, jusqu'aux nouvelles mesures
	const loading = $derived(navigating.to?.url.pathname === page.url.pathname);
</script>

<section class="card" aria-labelledby="history-title">
	<header>
		<h2 id="history-title" class="card-title">
			Historique <span class="muted period">sur {period.summary}</span>
		</h2>
		<nav aria-label="Période de l’historique">
			<ul class="periods">
				{#each PERIODS as p (p.param)}
					<li>
						<a
							href="{resolve('/conteneurs/[id=integer]', { id })}?{PERIOD_PARAM}={p.param}"
							aria-current={p.timeframe === timeframe ? 'true' : undefined}
							data-sveltekit-noscroll
							data-sveltekit-replacestate
						>
							{p.label}
						</a>
					</li>
				{/each}
			</ul>
		</nav>
	</header>

	{#if !metrics.online}
		<p class="muted">Historique indisponible : {metrics.error}</p>
	{:else}
		<div class={['charts', { loading }]} aria-busy={loading}>
			<MetricChart
				title="Processeur"
				{times}
				series={[{ label: 'CPU', color: 'var(--series-1)', values: cpu }]}
				yMax={cpuMax}
				{start}
				{end}
				{timeframe}
				formatValue={formatPercent}
			/>
			<MetricChart
				title="Mémoire"
				subtitle={memTotal > 0 ? `sur ${formatBytes(memTotal)} alloués` : undefined}
				{times}
				series={[{ label: 'Utilisée', color: 'var(--series-1)', values: memUsed }]}
				yMax={memMax}
				{start}
				{end}
				{timeframe}
				formatValue={formatBytes}
			/>
			<MetricChart
				title="Réseau"
				{times}
				series={[
					{ label: 'Entrant', color: 'var(--series-1)', values: netIn },
					{ label: 'Sortant', color: 'var(--series-2)', values: netOut }
				]}
				yMax={netMax}
				{start}
				{end}
				{timeframe}
				formatValue={formatRate}
			/>
		</div>
	{/if}
</section>

<style>
	header {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: var(--space-2) var(--space-4);
	}
	.period {
		font-size: var(--text-sm);
		font-weight: 400;
	}

	/* Sélecteur segmenté : des liens, pour une période partageable et un fonctionnement sans JavaScript */
	.periods {
		list-style: none;
		margin: 0;
		padding: 2px;
		display: flex;
		gap: 2px;
		background: var(--surface-2);
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
	}
	.periods a {
		display: block;
		padding: var(--space-1) var(--space-3);
		border-radius: calc(var(--radius-sm) - 2px);
		color: var(--muted);
		text-decoration: none;
		font-size: var(--text-sm);
		font-weight: 500;
	}
	.periods a:hover {
		color: var(--text);
	}
	.periods a[aria-current='true'] {
		color: var(--text);
		background: var(--surface);
		box-shadow: 0 0 0 1px var(--border);
	}

	.charts {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr));
		gap: var(--space-6);
		transition: opacity 0.2s ease;
	}
	.charts.loading {
		opacity: 0.5;
	}
</style>
