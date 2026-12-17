<script lang="ts">
	import type { PhysicalDiskDto } from '@homelab/shared';
	import Icon from '#lib/ui/Icon.svelte';
	import UsageBar from '#lib/ui/UsageBar.svelte';
	import DiskSummary from './DiskSummary.svelte';

	let { disks }: { disks: PhysicalDiskDto[] } = $props();
</script>

{#if disks.length === 0}
	<div class="card empty">
		<Icon name="disk" size="1.75rem" />
		<p>Aucun disque visible.</p>
	</div>
{:else}
	<ul class="disks">
		{#each disks as disk (disk.devPath)}
			<li class={['item', { warning: disk.health === 'warning' }]}>
				<DiskSummary {disk} />

				{#if disk.wearPercent !== null}
					<UsageBar
						label="Usure"
						ariaLabel="Usure de {disk.devPath}"
						ratio={disk.wearPercent / 100}
						detail="{disk.wearPercent} %"
					/>
				{/if}

				<dl class="props">
					<dt>Utilisation</dt>
					<dd>{disk.usedBy ?? 'Libre'}</dd>
					{#if disk.serial}
						<dt>N° de série</dt>
						<dd class="mono">{disk.serial}</dd>
					{/if}
				</dl>

				{#if disk.health === 'warning'}
					<p class="note warn">
						<Icon name="alert" /> Le test SMART signale un problème : sauvegardez ce disque et prévoyez
						son remplacement.
					</p>
				{:else if disk.kind === 'usb' && disk.health === 'unknown'}
					<p class="note">
						<Icon name="info" /> Les boîtiers USB transmettent rarement les données SMART.
					</p>
				{/if}
			</li>
		{/each}
	</ul>
{/if}

<style>
	.disks {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr));
		gap: var(--gap);
	}
	.item {
		display: grid;
		gap: var(--space-4);
		align-content: start;
		padding: var(--space-4) var(--space-5);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		box-shadow: var(--shadow-sm);
	}
	.item.warning {
		border-color: color-mix(in srgb, var(--warn) 50%, var(--border));
		background: color-mix(in srgb, var(--warn) 5%, var(--surface));
	}
	.props {
		grid-template-columns: max-content minmax(0, 1fr);
	}
	.props :global(dd) {
		text-align: right;
	}
	.note {
		display: flex;
		align-items: flex-start;
		gap: var(--space-2);
		font-size: var(--text-xs);
		color: var(--muted);
	}
	.note :global(svg) {
		margin-top: 0.15rem;
	}
	.note.warn {
		color: var(--warn);
	}
</style>
