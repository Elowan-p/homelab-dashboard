<script lang="ts">
	import { ICONS, type IconName } from './icons.js';

	interface Props {
		name: IconName;
		/** Taille en unités CSS, `1em` par défaut pour suivre le texte. */
		size?: string;
		/** Texte lu par les lecteurs d'écran ; sans lui, l'icône est décorative. */
		label?: string;
	}

	let { name, size = '1em', label }: Props = $props();
</script>

<svg
	class="icon"
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="2"
	stroke-linecap="round"
	stroke-linejoin="round"
	role={label ? 'img' : undefined}
	aria-label={label}
	aria-hidden={label ? undefined : 'true'}
>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- tracés constants définis ci-dessus -->
	{@html ICONS[name]}
</svg>

<style>
	.icon {
		flex: none;
		display: inline-block;
		vertical-align: middle;
	}
</style>
