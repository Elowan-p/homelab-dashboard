<script lang="ts">
	import { resolve } from '$app/paths';
	import { navigating, page } from '$app/state';
	import type { MetricPointDto, MetricsTimeframe, ServiceStatusDto } from '@homelab/shared';
	import { formatBytes, formatPercent, formatRate } from '#lib/ui/format.js';
	import { niceBytesCeiling, niceCeiling } from '#lib/metrics/chart.js';
	import { PERIOD_PARAM, PERIODS } from '#lib/metrics/history.js';
	import MetricChart from '#lib/metrics/MetricChart.svelte';
	import Icon from '#lib/ui/Icon.svelte';

	interface Props {
		id: number;
		metrics: ServiceStatusDto<MetricPointDto[]>;
		timeframe: MetricsTimeframe;
		fetchedAt: number;
	}

	let { id, metrics, timeframe, fetchedAt }: Props = $props();

	const period = $derived(PERIODS.find((p) => p.timeframe === timeframe) ?? PERIODS[0]);

	const all = $derived(metrics.online ? metrics.data : []);
	const end = $derived(Math.max(fetchedAt, all.at(-1)?.time ?? 0));
	const start = $derived(end - period.durationMs);
	const points = $derived(all.filter((p) => p.time >= start));

	const times = $derived(points.map((p) => p.time));
	const cpu = $derived(points.map((p) => p.cpuPercent));
	const memUsed = $derived(points.map((p) => p.memory.usedBytes));
	const netIn = $derived(points.map((p) => p.netInBytesPerSecond));
	const netOut = $derived(points.map((p) => p.netOutBytesPerSecond));

	const cpuMax = $derived(Math.min(100, niceCeiling(Math.max(1, ...cpu))));
	const memTotal = $derived(Math.max(0, ...points.map((p) => p.memory.totalBytes)));
	const memMax = $derived(memTotal > 0 ? memTotal : niceBytesCeiling(Math.max(0, ...memUsed)));
	const netMax = $derived(niceBytesCeiling(Math.max(1024, ...netIn, ...netOut)));

	const loading = $derived(navigating.to?.url.pathname === page.url.pathname);
</script>

<section class="card" aria-labelledby="history-title">
	<header class="card-header">
		<h2 id="history-title" class="card-title">
			<Icon name="activity" />
			Historique
			<span class="period">sur {period.summary}</span>
		</h2>
		<nav aria-label="Période de l’historique">
			<ul class="segmented">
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
	{:else if points.length === 0}
		<div class="empty">
			<Icon name="activity" size="1.75rem" />
			<p>Aucune mesure sur {period.summary} : le conteneur n’a pas tourné sur cette période.</p>
		</div>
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
	.period {
		font-size: var(--text-sm);
		font-weight: 400;
		color: var(--muted);
	}
	.segmented li {
		display: flex;
	}

	.charts {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr));
		gap: var(--space-8);
		transition: opacity 0.2s ease;
	}
	.charts.loading {
		opacity: 0.5;
	}
</style>
