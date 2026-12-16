<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import PageHeader from '#lib/components/PageHeader.svelte';
</script>

<svelte:head>
	<title>{page.status === 404 ? 'Introuvable' : 'Erreur'} · Homelab</title>
</svelte:head>

<PageHeader
	kicker="Erreur {page.status}"
	title={page.status === 404 ? 'Page introuvable' : 'Une erreur est survenue'}
/>

<section class="card">
	<p>{page.error?.message}</p>
	<p><a href={resolve('/')}>Retour à la vue d’ensemble</a></p>
</section>
