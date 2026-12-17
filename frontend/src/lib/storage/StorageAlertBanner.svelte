<script lang="ts">
	import { resolve } from '$app/paths';
	import RemountButton from './RemountButton.svelte';
	import type { StorageAlert } from './storage.js';

	let { alerts, showLink = true }: { alerts: StorageAlert[]; showLink?: boolean } = $props();
</script>

{#if alerts.length > 0}
	<section class="alert" role="alert" aria-labelledby="storage-alert-title">
		<h2 id="storage-alert-title" class="visually-hidden">Alertes de stockage</h2>
		<ul>
			{#each alerts as alert (alert.name)}
				<li>
					<div class="text">
						<p>
							<strong class="mono">{alert.name}</strong>
							{alert.problem === 'unmounted' ? 'démonté' : 'inaccessible'}
							{#if alert.path}<span class="path mono">({alert.path})</span>{/if}
						</p>
						{#if alert.problem === 'unmounted'}
							<p class="hint">
								Les conteneurs qui utilisent ce dossier voient un dossier vide jusqu’à ce que le
								disque soit remonté.
							</p>
						{/if}
					</div>
					{#if alert.remountable}<RemountButton name={alert.name} path={alert.path} />{/if}
				</li>
			{/each}
		</ul>
		{#if showLink}<a href={resolve('/stockage')}>Voir le stockage</a>{/if}
	</section>
{/if}

<style>
	.alert {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: var(--space-2) var(--space-4);
		background: color-mix(in srgb, var(--critical) 12%, var(--surface));
		border: 1px solid color-mix(in srgb, var(--critical) 55%, var(--border));
		border-radius: var(--radius);
		padding: var(--space-3) var(--space-5);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--space-2);
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-4);
	}
	.text > p:first-child::before {
		content: '⚠ ';
		color: var(--critical);
	}
	strong {
		color: var(--critical);
	}
	.path,
	.hint {
		color: var(--muted);
		font-size: var(--text-sm);
	}
	a {
		font-size: var(--text-sm);
		white-space: nowrap;
	}
</style>
