<script lang="ts">
	import type { PhysicalDiskDto } from '@homelab/shared';
	import { formatBytes } from '#lib/ui/format.js';
	import Icon from '#lib/ui/Icon.svelte';
	import { DISK_HEALTH_LABELS, DISK_KIND_LABELS } from './storage.js';

	let {
		disk
	}: { disk: Pick<PhysicalDiskDto, 'devPath' | 'model' | 'sizeBytes' | 'kind' | 'health'> } =
		$props();

	const tone = $derived(
		disk.health === 'ok' ? 'ok' : disk.health === 'warning' ? 'warn' : undefined
	);
</script>

<div class="summary">
	<span class="icon" aria-hidden="true">
		<Icon name={disk.kind === 'usb' ? 'plug' : 'disk'} />
	</span>
	<div class="text">
		<h3 class="model">{disk.model ?? 'Modèle inconnu'}</h3>
		<p class="meta">
			<span class="mono">{disk.devPath}</span>
			<span>·</span>
			<span>{DISK_KIND_LABELS[disk.kind]}</span>
			<span>·</span>
			<span class="num">{formatBytes(disk.sizeBytes)}</span>
		</p>
		<span class={['badge', tone]}><span class="dot"></span>{DISK_HEALTH_LABELS[disk.health]}</span>
	</div>
</div>

<style>
	.summary {
		display: flex;
		align-items: flex-start;
		gap: var(--space-3);
		min-width: 0;
	}
	.icon {
		display: grid;
		place-items: center;
		flex: none;
		width: 2.25rem;
		height: 2.25rem;
		border-radius: 10px;
		background: var(--surface-2);
		color: var(--muted);
	}
	.text {
		flex: 1;
		display: grid;
		justify-items: start;
		gap: 2px;
		min-width: 0;
	}
	.badge {
		margin-top: var(--space-2);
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
		gap: var(--space-1);
		font-size: var(--text-xs);
		color: var(--muted);
	}
</style>
