<script lang="ts">
	import type { Snippet } from 'svelte';
	import { usageLevel } from './format.js';
	import Icon from './Icon.svelte';
	import type { IconName } from './icons.js';

	interface Props {
		label: string;
		icon: IconName;
		/** Valeur principale, en gros. */
		value: string;
		/** Précision sous la valeur. */
		detail?: string;
		/** Taux d'occupation de 0 à 1 : ajoute une barre colorée selon le niveau. */
		ratio?: number;
		/** Couleur forcée de la valeur, sinon déduite de `ratio`. */
		tone?: 'ok' | 'warn' | 'critical' | 'muted';
		/** Rend toute la tuile cliquable. */
		href?: string;
		/** Contenu ajouté en bas de la tuile (mini-graphique…). */
		children?: Snippet;
	}

	let { label, icon, value, detail, ratio, tone, href, children }: Props = $props();

	const level = $derived(tone ?? (ratio === undefined ? undefined : usageLevel(ratio)));
	const percent = $derived(ratio === undefined ? 0 : Math.round(ratio * 100));
</script>

<svelte:element this={href ? 'a' : 'div'} {href} class={['tile', level, { link: href }]}>
	<div class="head">
		<span class="label">{label}</span>
		<span class="icon"><Icon name={icon} /></span>
	</div>
	<p class="value num">{value}</p>
	{#if detail}<p class="detail">{detail}</p>{/if}
	{#if ratio !== undefined}
		<div class="track" aria-hidden="true">
			<div class="fill" style:width="{percent}%"></div>
		</div>
	{/if}
	{@render children?.()}
</svelte:element>

<style>
	.tile {
		--level: var(--text);
		--bar: var(--ok);
		position: relative;
		display: grid;
		gap: var(--space-1);
		align-content: start;
		min-width: 0;
		padding: 0.875rem var(--space-5);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		box-shadow: var(--shadow-sm);
		color: var(--text);
		text-decoration: none;
		overflow: hidden;
	}
	.tile.ok {
		--bar: var(--ok);
	}
	.tile.warn {
		--level: var(--warn);
		--bar: var(--warn);
	}
	.tile.critical {
		--level: var(--critical);
		--bar: var(--critical);
	}
	.tile.muted {
		--level: var(--muted);
	}
	.link {
		transition:
			border-color 0.15s ease,
			background-color 0.15s ease;
	}
	.link:hover {
		border-color: var(--border-strong);
		background: var(--surface-2);
	}

	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-2);
	}
	.label {
		font-size: var(--text-sm);
		font-weight: 500;
		color: var(--muted);
	}
	.icon {
		display: grid;
		place-items: center;
		width: 1.75rem;
		height: 1.75rem;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		color: var(--muted);
		font-size: 0.95rem;
	}
	.value {
		font-size: var(--text-2xl);
		font-weight: 650;
		letter-spacing: -0.02em;
		line-height: 1.2;
		color: var(--level);
		overflow-wrap: anywhere;
	}
	.detail {
		font-size: var(--text-sm);
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
	.track {
		margin-top: var(--space-2);
		height: 0.3125rem;
		border-radius: var(--radius-pill);
		background: var(--track);
		overflow: hidden;
	}
	.fill {
		height: 100%;
		border-radius: inherit;
		background: var(--bar);
		transition: width 0.5s ease;
	}
</style>
