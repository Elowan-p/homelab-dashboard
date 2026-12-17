<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/ui/Icon.svelte';
	import RemountButton from './RemountButton.svelte';
	import type { StorageAlert } from './storage.js';

	let { alerts, showLink = true }: { alerts: StorageAlert[]; showLink?: boolean } = $props();
</script>

{#if alerts.length > 0}
	<section class="alert" role="alert" aria-labelledby="storage-alert-title">
		<span class="icon"><Icon name="alert" size="1.05rem" /></span>
		<div class="body">
			<h2 id="storage-alert-title">
				{alerts.length > 1 ? `${alerts.length} stockages en défaut` : 'Stockage en défaut'}
			</h2>
			<ul>
				{#each alerts as alert (alert.name)}
					<li>
						<div class="text">
							<p>
								<strong class="mono">{alert.name}</strong>
								{alert.problem === 'unmounted' ? 'est démonté' : 'est inaccessible'}
								{#if alert.path}<span class="path mono">{alert.path}</span>{/if}
							</p>
							{#if alert.problem === 'unmounted'}
								<p class="hint">
									Les conteneurs qui utilisent ce dossier voient un dossier vide tant que le disque
									n’est pas remonté.
								</p>
							{/if}
						</div>
						{#if alert.remountable}<RemountButton name={alert.name} path={alert.path} />{/if}
					</li>
				{/each}
			</ul>
		</div>
		{#if showLink}
			<a class="btn btn-ghost btn-sm see" href={resolve('/stockage')}>
				Voir le stockage <Icon name="arrow-right" />
			</a>
		{/if}
	</section>
{/if}

<style>
	.alert {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: var(--space-2) var(--space-4);
		padding: var(--space-3) var(--space-4);
		background: color-mix(in srgb, var(--critical) 8%, var(--surface));
		border: 1px solid color-mix(in srgb, var(--critical) 40%, var(--border));
		border-radius: var(--radius-lg);
	}
	.icon {
		display: grid;
		place-items: center;
		flex: none;
		width: 2rem;
		height: 2rem;
		border-radius: 50%;
		color: var(--critical);
		background: color-mix(in srgb, var(--critical) 15%, transparent);
	}
	.body {
		flex: 1;
		min-width: min(100%, 16rem);
		display: grid;
		gap: var(--space-1);
	}
	h2 {
		font-size: var(--text-sm);
		color: var(--critical);
		padding-top: 0.35rem;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--space-3);
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-2) var(--space-4);
	}
	.text {
		display: grid;
		gap: 2px;
		font-size: var(--text-sm);
		min-width: 0;
	}
	.path {
		margin-left: var(--space-1);
		color: var(--muted);
	}
	.hint {
		color: var(--muted);
		font-size: var(--text-xs);
	}
	.see {
		align-self: center;
	}
</style>
