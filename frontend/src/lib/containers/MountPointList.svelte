<script lang="ts">
	import type { MountPointDto } from '@homelab/shared';
	import { formatBytes } from '#lib/ui/format.js';
	import Icon from '#lib/ui/Icon.svelte';

	let { mountPoints }: { mountPoints: MountPointDto[] } = $props();
</script>

<section class="card" aria-labelledby="mounts-title">
	<header class="card-header">
		<h2 id="mounts-title" class="card-title"><Icon name="folder" /> Points de montage</h2>
	</header>

	{#if mountPoints.length === 0}
		<p class="muted note">Aucun disque déclaré dans la configuration.</p>
	{:else}
		<ul>
			{#each mountPoints as mount (mount.key)}
				<li>
					<div class="head">
						<span class="path mono">{mount.path || '—'}</span>
						<span class="tags">
							{#if mount.readOnly}<span class="badge warn">Lecture seule</span>{/if}
							{#if mount.sizeBytes !== null}
								<span class="pill num">{formatBytes(mount.sizeBytes)}</span>
							{/if}
						</span>
					</div>
					<p class="source">
						<span class="from">{mount.key === 'rootfs' ? 'Disque racine' : mount.key}</span>
						<span class="sep" aria-hidden="true">←</span>
						<span class="visually-hidden">monté depuis</span>
						<span class="mono">{mount.source}</span>
						<span class="kind">
							({mount.storage ? `stockage ${mount.storage}` : 'dossier de l’hôte'})
						</span>
					</p>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.note {
		font-size: var(--text-sm);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--space-2);
	}
	li {
		display: grid;
		gap: var(--space-1);
		min-width: 0;
		padding: var(--space-3);
		border-radius: var(--radius);
		background: var(--surface-2);
		border: 1px solid var(--border);
	}
	.head {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: var(--space-1) var(--space-2);
	}
	.path {
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.tags {
		display: inline-flex;
		gap: var(--space-1);
	}
	.source {
		font-size: var(--text-xs);
		color: var(--muted);
		overflow-wrap: anywhere;
	}
	.from {
		color: var(--faint);
	}
	.sep {
		margin: 0 var(--space-1);
		color: var(--faint);
	}
	.kind {
		color: var(--faint);
	}
</style>
