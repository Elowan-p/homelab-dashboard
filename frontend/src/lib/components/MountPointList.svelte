<script lang="ts">
	import type { MountPointDto } from '#lib/types.js';
	import { formatBytes } from '#lib/format.js';

	let { mountPoints }: { mountPoints: MountPointDto[] } = $props();

	// « Disque racine · 770 Go », « mp0 »
	const meta = (mount: MountPointDto) =>
		[
			mount.key === 'rootfs' ? 'Disque racine' : mount.key,
			mount.sizeBytes !== null ? formatBytes(mount.sizeBytes) : null
		]
			.filter(Boolean)
			.join(' · ');
</script>

<section class="card" aria-labelledby="mounts-title">
	<h2 id="mounts-title" class="card-title">Points de montage</h2>

	{#if mountPoints.length === 0}
		<p class="muted note">Aucun disque déclaré dans la configuration.</p>
	{:else}
		<ul>
			{#each mountPoints as mount (mount.key)}
				<li>
					<div class="head">
						<span class="path mono">{mount.path || '—'}</span>
						<span class="pills">
							{#if mount.readOnly}<span class="pill ro">Lecture seule</span>{/if}
							<span class="pill">{mount.storage ?? 'Dossier de l’hôte'}</span>
						</span>
					</div>
					<p class="source">
						<span class="visually-hidden">Source :</span>
						<span class="arrow" aria-hidden="true">←</span>
						<span class="mono">{mount.source}</span>
					</p>
					<p class="meta muted">
						{meta(mount)}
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
		gap: var(--space-3);
	}
	li {
		display: grid;
		gap: var(--space-1);
		min-width: 0;
	}
	li + li {
		padding-top: var(--space-3);
		border-top: 1px solid var(--border);
	}
	.head {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: baseline;
		gap: var(--space-1) var(--space-2);
	}
	.path {
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.pills {
		display: inline-flex;
		gap: var(--space-1);
	}
	.pill.ro {
		color: var(--warn);
		border-color: color-mix(in srgb, var(--warn) 45%, var(--border));
	}
	.source {
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
	}
	.arrow {
		color: var(--muted);
		margin-right: var(--space-1);
	}
	.meta {
		font-size: var(--text-xs);
	}
</style>
