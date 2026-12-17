<script lang="ts">
	interface Props {
		/** Largeur CSS (par défaut toute la largeur disponible). */
		width?: string;
		/** Hauteur CSS (par défaut une ligne de texte). */
		height?: string;
		/** Rayon des coins CSS. */
		radius?: string;
		/** Forme ronde (avatar, pastille). */
		circle?: boolean;
	}

	let { width = '100%', height = '0.875rem', radius = '6px', circle = false }: Props = $props();
</script>

<span
	class="skeleton"
	style:width
	style:height
	style:border-radius={circle ? '50%' : radius}
	aria-hidden="true"
></span>

<style>
	.skeleton {
		display: block;
		flex: none;
		max-width: 100%;
		background: linear-gradient(
				100deg,
				transparent 30%,
				color-mix(in srgb, var(--text) 6%, transparent) 50%,
				transparent 70%
			)
			var(--track);
		background-size: 200% 100%;
		background-attachment: fixed;
		animation: shimmer 1.4s ease-in-out infinite;
	}

	@keyframes shimmer {
		from {
			background-position: 150% 0;
		}
		to {
			background-position: -50% 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.skeleton {
			animation: none;
		}
	}
</style>
