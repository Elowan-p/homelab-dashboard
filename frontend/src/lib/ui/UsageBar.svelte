<script lang="ts">
	import { usageLevel } from './format.js';

	interface Props {
		label: string;
		ratio: number;
		detail: string;
		ariaLabel?: string;
		/** Barre seule suivie de la valeur, sans légende au-dessus (tableaux). */
		compact?: boolean;
	}

	let { label, ratio, detail, ariaLabel, compact = false }: Props = $props();

	const level = $derived(usageLevel(ratio));
	const percent = $derived(Math.round(ratio * 100));
</script>

<div class={['usage', level, { compact }]}>
	{#if !compact}
		<div class="legend">
			<span class="label">{label}</span>
			<span class="detail">{detail}</span>
		</div>
	{/if}
	<div
		class="track"
		role="meter"
		aria-label={ariaLabel ?? label}
		aria-valuemin={0}
		aria-valuemax={100}
		aria-valuenow={percent}
		aria-valuetext={detail}
	>
		<div class="fill" style:width="{Math.max(percent, ratio > 0 ? 2 : 0)}%"></div>
	</div>
	{#if compact}
		<span class="detail">{detail}</span>
	{/if}
</div>

<style>
	.usage {
		--level: var(--ok);
		display: grid;
		gap: 0.4rem;
		min-width: 0;
	}
	.usage.warn {
		--level: var(--warn);
	}
	.usage.critical {
		--level: var(--critical);
	}

	.legend {
		display: flex;
		justify-content: space-between;
		gap: var(--space-2);
		font-size: var(--text-sm);
	}
	.label {
		color: var(--muted);
	}
	.detail {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.track {
		height: 0.375rem;
		border-radius: var(--radius-pill);
		background: var(--track);
		overflow: hidden;
	}
	.fill {
		height: 100%;
		border-radius: inherit;
		background: var(--level);
		transition: width 0.5s ease;
	}

	.compact {
		grid-template-columns: minmax(3.5rem, 1fr) auto;
		align-items: center;
		gap: 0.6rem;
		font-size: 0.8125rem;
	}
	.compact .track {
		height: 0.3125rem;
	}
	.compact .detail {
		color: var(--muted);
		min-width: 3.25rem;
		text-align: right;
	}
</style>
