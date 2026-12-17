<script lang="ts">
	import type { PhysicalDiskDto } from '@homelab/shared';
	import { formatBytes } from '#lib/ui/format.js';
	import { DISK_HEALTH_LABELS, DISK_KIND_LABELS } from '#lib/storage/storage.js';

	let {
		disk
	}: { disk: Pick<PhysicalDiskDto, 'devPath' | 'model' | 'sizeBytes' | 'kind' | 'health'> } =
		$props();
</script>

<div class="summary">
	<div class="head">
		<h3 class="model">{disk.model ?? 'Modèle inconnu'}</h3>
		<span class={['health', disk.health]}>
			<span class="dot" aria-hidden="true"></span>
			{DISK_HEALTH_LABELS[disk.health]}
		</span>
	</div>
	<p class="meta">
		<span class="mono">{disk.devPath}</span>
		<span class="pill">{DISK_KIND_LABELS[disk.kind]}</span>
		<span class="size">{formatBytes(disk.sizeBytes)}</span>
	</p>
</div>

<style>
	.summary {
		display: grid;
		gap: var(--space-1);
	}
	.head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: var(--space-2);
	}
	.model {
		font-size: var(--text-md);
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
		font-size: var(--text-sm);
		color: var(--muted);
	}
	.size {
		font-variant-numeric: tabular-nums;
	}

	.health {
		--level: var(--muted);
		flex: none;
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
		font-size: var(--text-xs);
		color: var(--muted);
		white-space: nowrap;
	}
	.health.ok {
		--level: var(--ok);
	}
	.health.warning {
		--level: var(--warn);
		color: var(--warn);
		font-weight: 600;
	}
	.dot {
		width: var(--space-2);
		height: var(--space-2);
		border-radius: 50%;
		background: var(--level);
	}
</style>
