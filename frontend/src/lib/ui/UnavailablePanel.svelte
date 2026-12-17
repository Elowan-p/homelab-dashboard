<script lang="ts">
	import Icon from './Icon.svelte';
	import { REFRESH_SECONDS } from './refresh.js';

	let { message, title = 'Données indisponibles' }: { message: string; title?: string } = $props();

	const titleId = $props.id();
</script>

<section class="unavailable" role="alert" aria-labelledby={titleId}>
	<span class="icon"><Icon name="plug" size="1.25rem" /></span>
	<div class="text">
		<h2 id={titleId}>{title}</h2>
		<p>{message}</p>
		<p class="retry">Nouvel essai automatique toutes les {REFRESH_SECONDS} secondes.</p>
	</div>
</section>

<style>
	.unavailable {
		display: flex;
		gap: var(--space-4);
		align-items: flex-start;
		background: color-mix(in srgb, var(--critical) 7%, var(--surface));
		border: 1px solid color-mix(in srgb, var(--critical) 35%, var(--border));
		border-radius: var(--radius-lg);
		padding: var(--space-5);
	}
	.icon {
		display: grid;
		place-items: center;
		flex: none;
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 50%;
		color: var(--critical);
		background: color-mix(in srgb, var(--critical) 14%, transparent);
	}
	.text {
		display: grid;
		gap: var(--space-1);
	}
	h2 {
		font-size: var(--text-md);
	}
	.retry {
		font-size: var(--text-sm);
		color: var(--muted);
	}
</style>
