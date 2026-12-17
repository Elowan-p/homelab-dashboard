<script lang="ts">
	import { REFRESH_SECONDS } from '#lib/refresh.js';

	let { message, title = 'Données indisponibles' }: { message: string; title?: string } = $props();

	// Plusieurs panneaux peuvent coexister sur une page (ex. /stockage) : l'id doit être unique
	const titleId = $props.id();
</script>

<section class="unavailable" role="alert" aria-labelledby={titleId}>
	<h2 id={titleId}>{title}</h2>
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
