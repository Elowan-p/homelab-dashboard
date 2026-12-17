<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon from '#lib/ui/Icon.svelte';
</script>

<svelte:head>
	<title>{page.status === 404 ? 'Introuvable' : 'Erreur'} · Homelab</title>
</svelte:head>

<section class="error">
	<span class="icon" aria-hidden="true">
		<Icon name={page.status === 404 ? 'search' : 'alert'} size="1.5rem" />
	</span>
	<p class="kicker">Erreur {page.status}</p>
	<h1>{page.status === 404 ? 'Page introuvable' : 'Une erreur est survenue'}</h1>
	{#if page.error?.message}<p class="muted">{page.error.message}</p>{/if}
	<a class="btn btn-primary" href={resolve('/')}>
		<Icon name="dashboard" /> Retour à la vue d’ensemble
	</a>
</section>

<style>
	.error {
		display: grid;
		justify-items: center;
		gap: var(--space-3);
		padding: var(--space-12) var(--space-4);
		text-align: center;
	}
	.icon {
		display: grid;
		place-items: center;
		width: 3.25rem;
		height: 3.25rem;
		margin-bottom: var(--space-2);
		border-radius: 50%;
		background: var(--surface-2);
		border: 1px solid var(--border);
		color: var(--muted);
	}
	h1 {
		font-size: var(--text-2xl);
	}
	.btn {
		margin-top: var(--space-3);
	}
</style>
