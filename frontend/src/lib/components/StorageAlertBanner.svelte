<script lang="ts">
	import { resolve } from '$app/paths';
	import type { StorageAlertDto } from '#lib/types.js';

	let { alerts }: { alerts: StorageAlertDto[] } = $props();
</script>

{#if alerts.length > 0}
	<section class="alert" role="alert" aria-labelledby="storage-alert-title">
		<h2 id="storage-alert-title" class="visually-hidden">Alertes de stockage</h2>
		<ul>
			{#each alerts as alert (alert.name)}
				<!-- Un stockage avec un chemin est un dossier monté : inactif, c'est qu'il n'est plus monté -->
				<li>
					<strong class="mono">{alert.name}</strong>
					{alert.path ? 'démonté' : 'inactif'}
					{#if alert.path}<span class="path mono">({alert.path})</span>{/if}
				</li>
			{/each}
		</ul>
		<a href={resolve('/stockage')}>Voir le stockage</a>
	</section>
{/if}

<style>
	.alert {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: var(--space-2) var(--space-4);
		background: color-mix(in srgb, var(--warn) 12%, var(--surface));
		border: 1px solid color-mix(in srgb, var(--warn) 50%, var(--border));
		border-radius: var(--radius);
		padding: var(--space-3) var(--space-5);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--space-1);
	}
	li::before {
		content: '⚠ ';
		color: var(--warn);
	}
	strong {
		color: var(--warn);
	}
	.path {
		color: var(--muted);
		font-size: var(--text-sm);
	}
	a {
		font-size: var(--text-sm);
		white-space: nowrap;
	}
</style>
