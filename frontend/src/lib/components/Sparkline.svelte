<script lang="ts">
	import type { SparklinePointDto } from '#lib/types.js';
	import { formatPercent } from '#lib/format.js';
	import { niceCeiling, plotPaths } from '#lib/metrics.js';

	interface Props {
		points: SparklinePointDto[];
		/** Début du nom lu par les lecteurs d'écran, ex. « CPU de jellyfin sur la dernière heure » */
		label: string;
	}

	let { points, label }: Props = $props();

	const times = $derived(points.map((p) => p.time));
	const values = $derived(points.map((p) => p.cpuPercent));
	// Même règle que le graphique de la fiche : axe resserré sur la charge réelle, plafonné à 100 %
	const yMax = $derived(Math.min(100, niceCeiling(Math.max(1, ...values))));
	const paths = $derived(
		plotPaths(times, values, { start: times[0] ?? 0, end: times.at(-1) ?? 0, yMax })
	);
	const description = $derived(
		`${label} : entre ${formatPercent(Math.min(...values))} et ${formatPercent(Math.max(...values))}, échelle jusqu’à ${formatPercent(yMax)}`
	);
</script>

{#if points.length > 1}
	<svg
		class="sparkline"
		viewBox="0 0 100 100"
		preserveAspectRatio="none"
		role="img"
		aria-label={description}
	>
		<title>{description}</title>
		<path class="area" d={paths.area} />
		<path class="line" d={paths.line} vector-effect="non-scaling-stroke" />
	</svg>
{/if}

<style>
	.sparkline {
		display: block;
		width: 100%;
		height: var(--sparkline-height, 1.5rem);
		overflow: visible;
	}
	.area {
		fill: var(--series-1);
		opacity: 0.1;
	}
	.line {
		fill: none;
		stroke: var(--series-1);
		stroke-width: 1.5;
		stroke-linejoin: round;
		stroke-linecap: round;
	}
</style>
