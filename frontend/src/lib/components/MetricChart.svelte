<script lang="ts" module>
	export interface ChartSeries {
		label: string;
		/** Couleur CSS du tracé, ex. var(--series-1) ; jamais utilisée pour du texte */
		color: string;
		values: number[];
	}
</script>

<script lang="ts">
	import type { MetricsTimeframe } from '#lib/types.js';
	import { formatPointTime, formatTickTime, plotPaths, timeTicks } from '#lib/metrics.js';

	interface Props {
		title: string;
		/** Précision sous le titre, ex. « sur 4 Go alloués » */
		subtitle?: string;
		/** Heures des points (ms), croissantes ; une valeur par série et par heure */
		times: number[];
		series: ChartSeries[];
		/** Haut de l'axe vertical ; le bas est toujours 0 */
		yMax: number;
		start: number;
		end: number;
		timeframe: MetricsTimeframe;
		formatValue: (value: number) => string;
	}

	let { title, subtitle, times, series, yMax, start, end, timeframe, formatValue }: Props =
		$props();

	const uid = $props.id();

	// Point sous le pointeur ou choisi au clavier ; null quand le graphique n'est pas survolé
	let active = $state<number | null>(null);

	const domain = $derived({ start, end, yMax });
	const paths = $derived(series.map((s) => plotPaths(times, s.values, domain)));
	const yTicks = $derived([yMax, yMax / 2, 0]);
	const xTicks = $derived(
		timeTicks(start, end, timeframe)
			.map((time) => ({ time, left: xPercent(time) }))
			// Un libellé collé au bord déborderait du graphique
			.filter((tick) => tick.left > 6 && tick.left < 94)
	);

	function xPercent(time: number) {
		return ((time - start) / (end - start || 1)) * 100;
	}
	const yPercent = (value: number) => 100 - (Math.min(Math.max(value, 0), yMax) / yMax) * 100;

	// Résumé lu avant toute interaction : étendue et dernière valeur de chaque série
	const summary = $derived(
		series
			.map((s) => {
				const min = Math.min(...s.values);
				const max = Math.max(...s.values);
				const last = s.values.at(-1) ?? 0;
				return `${s.label} entre ${formatValue(min)} et ${formatValue(max)}, ${formatValue(last)} à la dernière mesure`;
			})
			.join(' ; ')
	);

	const pointText = (i: number) =>
		`${formatPointTime(times[i], timeframe)} : ${series
			.map((s) => `${s.label} ${formatValue(s.values[i])}`)
			.join(', ')}`;

	function nearestIndex(time: number) {
		let best = 0;
		for (let i = 1; i < times.length; i++) {
			if (Math.abs(times[i] - time) < Math.abs(times[best] - time)) best = i;
		}
		return best;
	}

	function onpointermove(event: PointerEvent) {
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const ratio = (event.clientX - box.left) / box.width;
		active = nearestIndex(start + ratio * (end - start));
	}

	function onkeydown(event: KeyboardEvent) {
		const last = times.length - 1;
		const current = active ?? last;
		const next: Record<string, number> = {
			ArrowLeft: current - 1,
			ArrowDown: current - 1,
			ArrowRight: current + 1,
			ArrowUp: current + 1,
			PageDown: current - 10,
			PageUp: current + 10,
			Home: 0,
			End: last
		};
		if (event.key === 'Escape') {
			active = null;
		} else if (event.key in next) {
			event.preventDefault();
			active = Math.min(Math.max(next[event.key], 0), last);
		}
	}

	const shownIndex = $derived(active ?? times.length - 1);
	const activeX = $derived(active === null ? 0 : xPercent(times[active]));
</script>

<figure class="chart" aria-labelledby="{uid}-title">
	<!-- Légende sur la ligne du titre : les graphiques voisins gardent leurs tracés alignés -->
	<figcaption>
		<span class="heading">
			<span id="{uid}-title" class="title">{title}</span>
			{#if subtitle}<span class="muted">{subtitle}</span>{/if}
		</span>

		{#if series.length > 1}
			<ul class="legend">
				{#each series as s (s.label)}
					<li><span class="key" style:--color={s.color} aria-hidden="true"></span>{s.label}</li>
				{/each}
			</ul>
		{/if}
	</figcaption>

	{#if times.length === 0}
		<p class="empty muted">Aucune mesure sur cette période.</p>
	{:else}
		<div class="frame">
			<div class="y-axis" aria-hidden="true">
				{#each yTicks as tick, i (i)}
					<span>{formatValue(tick)}</span>
				{/each}
			</div>

			<!-- Le curseur parcourt le temps : flèches, Page préc./suiv., Début et Fin au clavier -->
			<div
				class="plot"
				role="slider"
				tabindex="0"
				aria-label="{title}. {summary}"
				aria-orientation="horizontal"
				aria-valuemin={0}
				aria-valuemax={times.length - 1}
				aria-valuenow={shownIndex}
				aria-valuetext={pointText(shownIndex)}
				{onpointermove}
				onpointerdown={onpointermove}
				onpointerleave={() => (active = null)}
				onfocus={() => (active ??= times.length - 1)}
				onblur={() => (active = null)}
				{onkeydown}
			>
				<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
					{#each yTicks as tick, i (i)}
						<line
							class="grid"
							x1="0"
							x2="100"
							y1={yPercent(tick)}
							y2={yPercent(tick)}
							vector-effect="non-scaling-stroke"
						/>
					{/each}
					{#each paths as path, i (i)}
						<!-- Lavis sous la courbe seulement pour une série seule : deux aires se masqueraient -->
						{#if series.length === 1}
							<path class="area" d={path.area} style:fill={series[i].color} />
						{/if}
						<path
							class="line"
							d={path.line}
							style:stroke={series[i].color}
							vector-effect="non-scaling-stroke"
						/>
					{/each}
				</svg>

				{#if active !== null}
					<div class="crosshair" style:left="{activeX}%" aria-hidden="true"></div>
					{#each series as s (s.label)}
						<span
							class="dot"
							style:left="{activeX}%"
							style:top="{yPercent(s.values[active])}%"
							style:--color={s.color}
							aria-hidden="true"
						></span>
					{/each}
					<div
						class={['tooltip', { before: activeX > 55 }]}
						style:left="{activeX}%"
						aria-hidden="true"
					>
						<p class="muted">{formatPointTime(times[active], timeframe)}</p>
						{#each series as s (s.label)}
							<p>
								<span class="key" style:--color={s.color}></span>
								<strong>{formatValue(s.values[active])}</strong>
								{#if series.length > 1}<span class="muted">{s.label}</span>{/if}
							</p>
						{/each}
					</div>
				{/if}
			</div>

			<div class="x-axis" aria-hidden="true">
				{#each xTicks as tick (tick.time)}
					<span style:left="{tick.left}%">{formatTickTime(tick.time, timeframe)}</span>
				{/each}
			</div>
		</div>

		<details>
			<summary>Valeurs mesurées</summary>
			<div class="table-scroll">
				<table>
					<thead>
						<tr>
							<th scope="col">Heure</th>
							{#each series as s (s.label)}
								<th scope="col" class="num">{s.label}</th>
							{/each}
						</tr>
					</thead>
					<tbody>
						<!-- Plus récent en premier : c'est ce qu'on vient chercher -->
						{#each times.toReversed() as time, r (time)}
							{@const i = times.length - 1 - r}
							<tr>
								<td>{formatPointTime(time, timeframe)}</td>
								{#each series as s (s.label)}
									<td class="num">{formatValue(s.values[i])}</td>
								{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</details>
	{/if}
</figure>

<style>
	.chart {
		margin: 0;
		display: grid;
		gap: var(--space-2);
		align-content: start;
		min-width: 0;
	}

	figcaption {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: var(--space-1) var(--space-3);
		font-size: var(--text-sm);
	}
	.heading {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--space-2);
	}
	.title {
		font-weight: 600;
	}

	.legend {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-4);
		font-size: var(--text-xs);
		color: var(--muted);
	}
	.legend li {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
	}

	/* Clé en trait court, comme le tracé qu'elle désigne */
	.key {
		display: inline-block;
		width: 0.75rem;
		height: 2px;
		border-radius: 1px;
		background: var(--color);
		vertical-align: middle;
	}

	.empty {
		font-size: var(--text-sm);
		padding: var(--space-8) 0;
		text-align: center;
	}

	.frame {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		grid-template-rows: 9rem auto;
		column-gap: var(--space-2);
	}

	/* Trois libellés répartis du haut en bas, centrés sur leur ligne de grille */
	.y-axis {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		margin-block: -0.5em;
		font-size: var(--text-xs);
		line-height: 1;
		color: var(--muted);
		text-align: right;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.plot {
		position: relative;
		cursor: crosshair;
		/* Le défilement vertical reste possible au doigt ; le glissement horizontal parcourt la courbe */
		touch-action: pan-y;
		border-radius: 2px;
	}
	svg {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.grid {
		stroke: var(--border);
		stroke-width: 1;
	}
	.area {
		opacity: 0.1;
	}
	.line {
		fill: none;
		stroke-width: 2;
		stroke-linejoin: round;
		stroke-linecap: round;
	}

	.crosshair {
		position: absolute;
		top: 0;
		bottom: 0;
		width: 1px;
		background: var(--muted);
		pointer-events: none;
	}
	.dot {
		position: absolute;
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: var(--color);
		box-shadow: 0 0 0 2px var(--surface);
		transform: translate(-50%, -50%);
		pointer-events: none;
	}

	.tooltip {
		position: absolute;
		top: 0;
		margin-left: var(--space-3);
		padding: var(--space-2) var(--space-3);
		background: var(--surface-2);
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		box-shadow: 0 4px 16px rgb(0 0 0 / 0.2);
		font-size: var(--text-xs);
		white-space: nowrap;
		pointer-events: none;
		z-index: 1;
	}
	/* Passé le milieu, l'infobulle bascule à gauche du curseur pour rester dans le cadre */
	.tooltip.before {
		margin-left: 0;
		transform: translateX(calc(-100% - var(--space-3)));
	}
	.tooltip p {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}
	.tooltip strong {
		font-variant-numeric: tabular-nums;
	}

	.x-axis {
		grid-column: 2;
		position: relative;
		height: 1.5rem;
		font-size: var(--text-xs);
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
	.x-axis span {
		position: absolute;
		top: var(--space-1);
		transform: translateX(-50%);
		white-space: nowrap;
	}

	details {
		font-size: var(--text-xs);
	}
	summary {
		cursor: pointer;
		color: var(--muted);
		width: fit-content;
	}
	.table-scroll {
		max-height: 12rem;
		overflow-y: auto;
		margin-top: var(--space-2);
	}
	table {
		width: 100%;
		border-collapse: collapse;
	}
	th {
		position: sticky;
		top: 0;
		background: var(--surface);
		text-align: left;
		font-weight: 500;
		color: var(--muted);
	}
	th,
	td {
		padding: var(--space-1) var(--space-2);
		border-bottom: 1px solid var(--border);
		white-space: nowrap;
	}
	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
</style>
