<script lang="ts">
	import type { PhysicalDiskDto } from '@homelab/shared';
	import DiskSummary from './DiskSummary.svelte';
	import UsageBar from '#lib/ui/UsageBar.svelte';

	let { disks }: { disks: PhysicalDiskDto[] } = $props();
</script>

<section class="disks" aria-labelledby="disks-title">
	<h2 id="disks-title" class="card-title">Disques physiques</h2>

	{#if disks.length === 0}
		<p class="card muted">Aucun disque visible.</p>
	{:else}
		<ul>
			{#each disks as disk (disk.devPath)}
				<li class={['card', { warning: disk.health === 'warning' }]}>
					<DiskSummary {disk} />

					{#if disk.wearPercent !== null}
						<UsageBar
							label="Usure"
							ariaLabel="Usure de {disk.devPath}"
							ratio={disk.wearPercent / 100}
							detail="{disk.wearPercent} %"
						/>
					{/if}

					<dl>
						<div>
							<dt>Utilisation</dt>
							<dd>{disk.usedBy ?? 'Libre'}</dd>
						</div>
						{#if disk.serial}
							<div>
								<dt>Numéro de série</dt>
								<dd class="mono">{disk.serial}</dd>
							</div>
						{/if}
					</dl>

					{#if disk.kind === 'usb' && disk.health === 'unknown'}
						<p class="note muted">Les boîtiers USB transmettent rarement les données SMART.</p>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.disks {
		display: grid;
		gap: var(--space-3);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr));
		gap: var(--gap);
	}
	li.warning {
		border-color: color-mix(in srgb, var(--warn) 55%, var(--border));
	}

	dl {
		margin: 0;
		display: grid;
		gap: var(--space-1);
		font-size: var(--text-sm);
	}
	dl div {
		display: flex;
		justify-content: space-between;
		gap: var(--space-2);
	}
	dt {
		color: var(--muted);
	}
	dd {
		margin: 0;
		text-align: right;
		overflow-wrap: anywhere;
	}
	.note {
		font-size: var(--text-xs);
	}
</style>
