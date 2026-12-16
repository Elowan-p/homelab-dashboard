<script lang="ts">
	import { REFRESH_SECONDS } from '#lib/refresh.js';

	let { message }: { message: string } = $props();
</script>

<section class="unavailable" role="alert" aria-labelledby="unavailable-title">
	<h2 id="unavailable-title">Données indisponibles</h2>
	<p>{message}</p>
	<p class="muted">Nouvel essai automatique toutes les {REFRESH_SECONDS} secondes.</p>
</section>

<style>
	.unavailable {
		display: grid;
		gap: var(--space-2);
		background: color-mix(in srgb, var(--critical) 10%, var(--surface));
		border: 1px solid color-mix(in srgb, var(--critical) 45%, var(--border));
		border-radius: var(--radius);
		padding: var(--space-5);
	}
	h2 {
		font-size: var(--text-lg);
		color: var(--critical);
	}
	.muted {
		font-size: var(--text-sm);
	}
</style>
