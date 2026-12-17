<script lang="ts">
	import '../app.css';
	import { invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import favicon from '#lib/assets/favicon.svg';
	import Notifications from '#lib/components/Notifications.svelte';
	import { REFRESH_SECONDS } from '#lib/refresh.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	let refreshing = $state(false);

	const links = [
		{ href: resolve('/'), label: 'Vue d’ensemble', exact: true },
		{ href: resolve('/conteneurs'), label: 'Conteneurs', exact: false },
		{ href: resolve('/stockage'), label: 'Stockage', exact: false }
	];

	const isActive = (link: (typeof links)[number]) =>
		link.exact ? page.url.pathname === link.href : page.url.pathname.startsWith(link.href);

	const user = $derived(page.data.user);
	const fetchedAt = $derived(page.data.fetchedAt);
	const updatedAt = $derived(fetchedAt && new Date(fetchedAt).toLocaleTimeString('fr-FR'));

	async function refresh() {
		if (refreshing || !user) return;
		refreshing = true;
		try {
			await invalidate('app:proxmox');
		} finally {
			refreshing = false;
		}
	}

	// Rafraîchissement automatique, en pause tant que l'onglet est caché
	$effect(() => {
		const timer = setInterval(() => {
			if (!document.hidden) void refresh();
		}, REFRESH_SECONDS * 1000);
		return () => clearInterval(timer);
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<!-- Au retour sur l'onglet, on rafraîchit tout de suite plutôt que d'attendre le prochain tick -->
<svelte:document onvisibilitychange={() => !document.hidden && void refresh()} />

<header class="topbar">
	<div class="topbar-inner">
		<a class="brand" href={resolve('/')}>Homelab</a>

		{#if user}
			<nav aria-label="Navigation principale">
				<ul>
					{#each links as link (link.href)}
						<li>
							<a href={link.href} aria-current={isActive(link) ? 'page' : undefined}>
								{link.label}
							</a>
						</li>
					{/each}
				</ul>
			</nav>

			<div class="status">
				{#if fetchedAt}
					<p class="updated">
						<span class="label">Mis à jour à</span>
						<time datetime={fetchedAt}>{updatedAt}</time>
					</p>
				{/if}
				<button type="button" onclick={refresh} disabled={refreshing} aria-busy={refreshing}>
					<span class={['icon', { spinning: refreshing }]} aria-hidden="true">↻</span>
					{refreshing ? 'Actualisation…' : 'Actualiser'}
				</button>
				<form method="POST" action={resolve('/deconnexion')}>
					<button type="submit" title="Connecté en tant que {user.username}">Se déconnecter</button>
				</form>
			</div>
		{/if}
	</div>
</header>

<main>
	{@render children()}
</main>

<Notifications />

<style>
	.topbar {
		position: sticky;
		top: 0;
		z-index: 1;
		background: color-mix(in srgb, var(--bg) 85%, transparent);
		backdrop-filter: blur(8px);
		border-bottom: 1px solid var(--border);
	}
	.topbar-inner {
		max-width: var(--content-width);
		margin: 0 auto;
		padding: var(--space-3) var(--space-5);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-6);
	}

	.brand {
		font-weight: 700;
		font-size: var(--text-lg);
		color: var(--text);
		text-decoration: none;
		letter-spacing: -0.01em;
	}

	nav ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		gap: var(--space-1);
	}
	nav a {
		display: block;
		padding: var(--space-1) var(--space-3);
		border-radius: var(--radius-sm);
		color: var(--muted);
		text-decoration: none;
		font-size: var(--text-sm);
		font-weight: 500;
	}
	nav a:hover {
		color: var(--text);
		background: var(--surface-2);
	}
	nav a[aria-current='page'] {
		color: var(--text);
		background: var(--surface);
		box-shadow: inset 0 0 0 1px var(--border);
	}

	.status {
		margin-left: auto;
		display: flex;
		align-items: center;
		gap: var(--space-3);
	}
	.updated {
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
		color: var(--muted);
	}

	button {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		padding: var(--space-1) var(--space-3);
		border-radius: var(--radius-sm);
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--text);
		font-size: var(--text-sm);
		cursor: pointer;
	}
	button:hover:not(:disabled) {
		background: var(--surface-2);
	}
	button:disabled {
		cursor: progress;
		color: var(--muted);
	}
	.icon {
		display: inline-block;
		font-size: 1.1em;
		line-height: 1;
	}
	.spinning {
		animation: spin 0.8s linear infinite;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	main {
		max-width: var(--content-width);
		margin: 0 auto;
		padding: var(--space-8) var(--space-5) var(--space-12);
		display: grid;
		gap: var(--gap);
	}

	/* Petit écran : la navigation passe sur sa propre ligne, l'heure se cache */
	@media (max-width: 40rem) {
		nav {
			order: 3;
			flex-basis: 100%;
			overflow-x: auto;
		}
		.updated .label {
			display: none;
		}
		main {
			padding-top: var(--space-6);
		}
	}
</style>
