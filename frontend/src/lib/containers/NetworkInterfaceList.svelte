<script lang="ts">
	import type { ContainerDetailDto } from '@homelab/shared';
	import { formatBytes } from '#lib/ui/format.js';

	let { container }: { container: Pick<ContainerDetailDto, 'interfaces' | 'network' | 'running'> } =
		$props();
</script>

<section class="card" aria-labelledby="network-title">
	<header>
		<h2 id="network-title" class="card-title">Réseau</h2>
		{#if container.running}
			<p class="traffic muted">
				↓ {formatBytes(container.network.inBytes)} · ↑ {formatBytes(container.network.outBytes)}
				<span class="visually-hidden">reçus et envoyés depuis le démarrage</span>
			</p>
		{/if}
	</header>

	{#if container.interfaces.length === 0}
		<p class="muted note">Aucune interface réseau déclarée.</p>
	{:else}
		<ul>
			{#each container.interfaces as iface (iface.name)}
				<li>
					<div class="head">
						<span class="name mono">{iface.name}</span>
						{#if iface.bridge}<span class="pill">{iface.bridge}</span>{/if}
					</div>
					<dl>
						<dt>Adresses</dt>
						<dd class="mono">
							{#if iface.addresses.length > 0}
								{#each iface.addresses as address (address)}
									<span class="address">{address}</span>
								{/each}
							{:else}
								<span class="muted">{container.running ? 'Aucune' : 'Conteneur arrêté'}</span>
							{/if}
						</dd>
						<dt>IPv4</dt>
						<dd class="mono">{iface.ipv4Config ?? '—'}</dd>
						{#if iface.ipv6Config}
							<dt>IPv6</dt>
							<dd class="mono">{iface.ipv6Config}</dd>
						{/if}
						{#if iface.gateway}
							<dt>Passerelle</dt>
							<dd class="mono">{iface.gateway}</dd>
						{/if}
						{#if iface.macAddress}
							<dt>MAC</dt>
							<dd class="mono">{iface.macAddress}</dd>
						{/if}
					</dl>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	header {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: baseline;
		gap: var(--space-2) var(--space-4);
	}
	.traffic,
	.note {
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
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
		gap: var(--space-2);
	}
	li + li {
		padding-top: var(--space-3);
		border-top: 1px solid var(--border);
	}
	.head {
		display: flex;
		align-items: baseline;
		gap: var(--space-2);
	}
	.name {
		font-weight: 600;
	}
	dl {
		margin: 0;
		display: grid;
		grid-template-columns: 6rem minmax(0, 1fr);
		gap: var(--space-1) var(--space-3);
		font-size: var(--text-sm);
	}
	dt {
		color: var(--muted);
	}
	dd {
		margin: 0;
		overflow-wrap: anywhere;
	}
	.address {
		display: block;
	}
</style>
