<script lang="ts">
	import '../app.css';
	import { cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fly } from 'svelte/transition';
	import { invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { navigating, page } from '$app/state';
	import favicon from '#lib/assets/favicon.svg';
	import StorageAlertBanner from '#lib/storage/StorageAlertBanner.svelte';
	import ConfirmDialog from '#lib/ui/ConfirmDialog.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import type { IconName } from '#lib/ui/icons.js';
	import Notifications from '#lib/ui/Notifications.svelte';
	import PageSkeleton from '#lib/ui/PageSkeleton.svelte';
	import { REFRESH_SECONDS } from '#lib/ui/refresh.js';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();
	let refreshing = $state(false);
	let now = $state(Date.now());

	const user = $derived(page.data.user);
	const alertCount = $derived(data.storageAlerts.length);

	const links: { href: string; label: string; icon: IconName; exact: boolean }[] = [
		{ href: resolve('/'), label: 'Vue d’ensemble', icon: 'dashboard', exact: true },
		{ href: resolve('/conteneurs'), label: 'Conteneurs', icon: 'box', exact: false },
		{ href: resolve('/stockage'), label: 'Stockage', icon: 'storage', exact: false }
	];

	/** Page vers laquelle on navigue (autre chemin que l'actuel), sinon `null`. */
	const destination = $derived.by(() => {
		const to = navigating.to;
		if (!to?.route.id || navigating.type === 'leave') return null;
		return to.url.pathname === page.url.pathname ? null : to;
	});

	/** L'onglet cliqué s'allume tout de suite, sans attendre la fin du chargement. */
	const currentPath = $derived(destination?.url.pathname ?? page.url.pathname);

	const isActive = (link: { href: string; exact: boolean }) =>
		link.exact ? currentPath === link.href : currentPath.startsWith(link.href);

	/**
	 * Le squelette n'apparaît que si le chargement dépasse ce délai : en dessous
	 * (données préchargées au survol, réponse rapide), il ne ferait que clignoter.
	 */
	const SKELETON_DELAY_MS = 150;
	let slowPath = $state<string | null>(null);

	$effect(() => {
		const path = destination?.url.pathname;
		slowPath = null;
		if (!path) return;
		const timer = setTimeout(() => (slowPath = path), SKELETON_DELAY_MS);
		return () => clearTimeout(timer);
	});

	const skeletonRoute = $derived(
		destination && slowPath === destination.url.pathname ? destination.route.id : null
	);
	/** Change à chaque page (ou squelette) affichée : rejoue l'animation d'entrée. */
	const viewKey = $derived(skeletonRoute ? `skeleton:${skeletonRoute}` : page.url.pathname);
	const enter = $derived({
		y: 10,
		duration: prefersReducedMotion.current ? 0 : 260,
		easing: cubicOut
	});

	const fetchedAt = $derived(page.data.fetchedAt);
	const updatedLabel = $derived.by(() => {
		if (!fetchedAt) return null;
		const at = Date.parse(fetchedAt);
		const seconds = Math.max(0, Math.round((now - at) / 1000));
		if (seconds < 5) return 'à l’instant';
		if (seconds < 60) return `il y a ${seconds} s`;
		return `à ${new Date(at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
	});

	async function refresh() {
		if (refreshing || !user) return;
		refreshing = true;
		try {
			await invalidate('app:proxmox');
		} finally {
			refreshing = false;
		}
	}

	$effect(() => {
		const refreshTimer = setInterval(() => {
			if (!document.hidden) void refresh();
		}, REFRESH_SECONDS * 1000);
		const clockTimer = setInterval(() => (now = Date.now()), 5000);
		return () => {
			clearInterval(refreshTimer);
			clearInterval(clockTimer);
		};
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<svelte:document onvisibilitychange={() => !document.hidden && void refresh()} />

{#snippet brand()}
	<a class="brand" href={resolve('/')}>
		<span class="logo" aria-hidden="true"><Icon name="server" size="1.05rem" /></span>
		<span>Homelab</span>
	</a>
{/snippet}

{#snippet refreshButton(withLabel: boolean)}
	<button
		type="button"
		class={['btn', withLabel ? 'btn-sm refresh' : 'btn-ghost btn-icon']}
		onclick={refresh}
		disabled={refreshing}
		aria-busy={refreshing}
		aria-label={withLabel ? undefined : 'Actualiser'}
		title="Actualisation automatique toutes les {REFRESH_SECONDS} s"
	>
		<span class={['spin-icon', { spinning: refreshing }]}><Icon name="refresh" /></span>
		{#if withLabel}{refreshing ? 'Actualisation…' : 'Actualiser'}{/if}
	</button>
{/snippet}

{#snippet logoutButton()}
	<form method="POST" action={resolve('/deconnexion')}>
		<button
			type="submit"
			class="btn btn-ghost btn-icon"
			aria-label="Se déconnecter"
			title="Se déconnecter"
		>
			<Icon name="logout" />
		</button>
	</form>
{/snippet}

{#if user}
	<div class="shell">
		<aside class="sidebar">
			<div class="sidebar-inner">
				{@render brand()}

				<nav aria-label="Navigation principale">
					<ul>
						{#each links as link (link.href)}
							<li>
								<a href={link.href} aria-current={isActive(link) ? 'page' : undefined}>
									<Icon name={link.icon} size="1.1rem" />
									<span class="label">{link.label}</span>
									{#if link.icon === 'storage' && alertCount > 0}
										<span class="alert-count" title="{alertCount} alerte(s) de stockage">
											{alertCount}
										</span>
									{/if}
								</a>
							</li>
						{/each}
					</ul>
				</nav>

				<div class="sidebar-footer">
					<div class="sync">
						<span class={['dot', 'live', { stale: refreshing }]} aria-hidden="true"></span>
						<p>
							<span class="sync-title">Données Proxmox</span>
							{#if updatedLabel}
								<span class="sync-time">
									Actualisé <time datetime={fetchedAt}>{updatedLabel}</time>
								</span>
							{/if}
						</p>
					</div>
					{@render refreshButton(true)}

					<div class="user">
						<span class="avatar" aria-hidden="true">{user.username.slice(0, 1).toUpperCase()}</span>
						<span class="username" title={user.username}>{user.username}</span>
						{@render logoutButton()}
					</div>
				</div>
			</div>
		</aside>

		<header class="mobile-bar">
			{@render brand()}
			<div class="mobile-actions">
				{#if updatedLabel}
					<span class="sync-time"><time datetime={fetchedAt}>{updatedLabel}</time></span>
				{/if}
				{@render refreshButton(false)}
				{@render logoutButton()}
			</div>
		</header>

		<main>
			<StorageAlertBanner
				alerts={data.storageAlerts}
				showLink={!page.url.pathname.startsWith(resolve('/stockage'))}
			/>
			{#key viewKey}
				<div class="view" in:fly={enter}>
					{#if skeletonRoute}
						<PageSkeleton routeId={skeletonRoute} />
					{:else}
						{@render children()}
					{/if}
				</div>
			{/key}
		</main>

		<nav class="tabbar" aria-label="Navigation principale (mobile)">
			{#each links as link (link.href)}
				<a href={link.href} aria-current={isActive(link) ? 'page' : undefined}>
					<span class="tab-icon">
						<Icon name={link.icon} size="1.25rem" />
						{#if link.icon === 'storage' && alertCount > 0}
							<span class="tab-dot" aria-label="{alertCount} alerte(s)"></span>
						{/if}
					</span>
					<span>{link.label}</span>
				</a>
			{/each}
		</nav>
	</div>
{:else}
	<main class="public">
		{@render children()}
	</main>
{/if}

<ConfirmDialog />
<Notifications />

<style>
	.shell {
		display: grid;
		grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
		min-height: 100dvh;
	}

	/* ——— Marque ——— */
	.brand {
		display: inline-flex;
		align-items: center;
		gap: var(--space-3);
		color: var(--text);
		font-weight: 650;
		font-size: var(--text-md);
		letter-spacing: -0.01em;
		text-decoration: none;
	}
	.logo {
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		border-radius: 9px;
		color: #fff;
		background: linear-gradient(135deg, var(--accent), var(--accent-strong) 60%, #8b5cf6);
		box-shadow: 0 4px 14px color-mix(in srgb, var(--accent) 35%, transparent);
	}

	/* ——— Barre latérale ——— */
	.sidebar {
		background: var(--bg-raised);
		border-right: 1px solid var(--border);
	}
	.sidebar-inner {
		position: sticky;
		top: 0;
		height: 100dvh;
		display: flex;
		flex-direction: column;
		gap: var(--space-6);
		padding: var(--space-5) var(--space-3);
	}
	.sidebar-inner > .brand {
		padding: 0 var(--space-2);
	}
	.sidebar nav ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 2px;
	}
	.sidebar nav a {
		position: relative;
		display: flex;
		align-items: center;
		gap: var(--space-3);
		padding: 0.55rem var(--space-3);
		border-radius: var(--radius-sm);
		color: var(--muted);
		font-size: var(--text-sm);
		font-weight: 500;
		text-decoration: none;
		transition:
			background-color 0.15s ease,
			color 0.15s ease;
	}
	.sidebar nav a:hover {
		color: var(--text);
		background: var(--surface-hover);
	}
	.sidebar nav a[aria-current='page'] {
		color: var(--text);
		background: var(--surface-2);
		box-shadow: inset 0 0 0 1px var(--border);
	}
	.sidebar nav a[aria-current='page']::before {
		content: '';
		position: absolute;
		left: -0.75rem;
		top: 0.5rem;
		bottom: 0.5rem;
		width: 3px;
		border-radius: 0 3px 3px 0;
		background: var(--accent);
	}
	.sidebar nav a[aria-current='page'] :global(svg) {
		color: var(--accent);
	}
	.label {
		flex: 1;
	}
	.alert-count {
		display: grid;
		place-items: center;
		min-width: 1.25rem;
		height: 1.25rem;
		padding: 0 0.3rem;
		border-radius: var(--radius-pill);
		background: var(--critical);
		color: #fff;
		font-size: 0.6875rem;
		font-weight: 700;
	}

	.sidebar-footer {
		margin-top: auto;
		display: grid;
		gap: var(--space-3);
	}
	.sync {
		display: flex;
		align-items: flex-start;
		gap: var(--space-3);
		padding: 0 var(--space-2);
	}
	.sync .dot {
		margin-top: 0.4rem;
		color: var(--ok);
	}
	.sync .dot.stale {
		color: var(--warn);
	}
	.sync p {
		display: grid;
		font-size: var(--text-xs);
	}
	.sync-title {
		font-weight: 500;
	}
	.sync-time {
		color: var(--muted);
		font-size: var(--text-xs);
		font-variant-numeric: tabular-nums;
	}
	.refresh {
		width: 100%;
	}
	.spin-icon {
		display: inline-flex;
	}
	.spinning {
		animation: spin 0.8s linear infinite;
	}

	.user {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		padding: var(--space-3) var(--space-1) 0 var(--space-2);
		border-top: 1px solid var(--border);
	}
	.avatar {
		display: grid;
		place-items: center;
		flex: none;
		width: 1.875rem;
		height: 1.875rem;
		border-radius: 50%;
		background: var(--surface-2);
		border: 1px solid var(--border-strong);
		font-size: var(--text-xs);
		font-weight: 600;
	}
	.username {
		flex: 1;
		min-width: 0;
		font-size: var(--text-sm);
		font-weight: 500;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* ——— Contenu ——— */
	main {
		width: 100%;
		max-width: var(--content-width);
		margin: 0 auto;
		padding: var(--space-6) var(--space-8) var(--space-8);
		display: grid;
		gap: var(--space-4);
		align-content: start;
	}
	.view {
		display: grid;
		gap: inherit;
		align-content: start;
		min-width: 0;
	}
	main.public {
		min-height: 100dvh;
		align-content: center;
		padding: var(--space-6) var(--space-4);
	}

	/* ——— Mobile ——— */
	.mobile-bar,
	.tabbar {
		display: none;
	}

	@media (max-width: 60rem) {
		.shell {
			grid-template-columns: minmax(0, 1fr);
		}
		.sidebar {
			display: none;
		}
		.mobile-bar {
			position: sticky;
			top: 0;
			z-index: 10;
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: var(--space-3);
			padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
			background: color-mix(in srgb, var(--bg) 85%, transparent);
			backdrop-filter: blur(12px);
			border-bottom: 1px solid var(--border);
		}
		.mobile-actions {
			display: flex;
			align-items: center;
			gap: var(--space-1);
		}
		main {
			padding: var(--space-5) var(--space-4) calc(var(--space-12) + 4rem);
			gap: var(--space-5);
		}
		.tabbar {
			position: fixed;
			left: 0;
			right: 0;
			bottom: 0;
			z-index: 10;
			display: grid;
			grid-template-columns: repeat(3, 1fr);
			padding: var(--space-1) var(--space-2) calc(var(--space-1) + env(safe-area-inset-bottom));
			background: color-mix(in srgb, var(--bg-raised) 92%, transparent);
			backdrop-filter: blur(12px);
			border-top: 1px solid var(--border);
		}
		.tabbar a {
			display: grid;
			justify-items: center;
			gap: 2px;
			padding: var(--space-2) var(--space-1);
			border-radius: var(--radius-sm);
			color: var(--muted);
			font-size: 0.6875rem;
			font-weight: 500;
			text-decoration: none;
		}
		.tabbar a[aria-current='page'] {
			color: var(--accent);
		}
		.tab-icon {
			position: relative;
			display: flex;
		}
		.tab-dot {
			position: absolute;
			top: -2px;
			right: -4px;
			width: 0.5rem;
			height: 0.5rem;
			border-radius: 50%;
			background: var(--critical);
			box-shadow: 0 0 0 2px var(--bg-raised);
		}
	}
</style>
