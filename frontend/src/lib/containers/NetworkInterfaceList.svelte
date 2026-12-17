<script lang="ts">
	import type { ContainerDetailDto } from '@homelab/shared';
	import Icon from '#lib/ui/Icon.svelte';

	let { container }: { container: Pick<ContainerDetailDto, 'interfaces' | 'running'> } = $props();
</script>

<section class="card" aria-labelledby="network-title">
	<header class="card-header">
		<h2 id="network-title" class="card-title"><Icon name="network" /> Réseau</h2>
	</header>

	{#if container.interfaces.length === 0}
		<p class="muted note">Aucune interface réseau déclarée.</p>
	{:else}
		<ul>
			{#each container.interfaces as iface (iface.name)}
				<li>
					<div class="head">
						<span class="name mono">{iface.name}</span>
						{#if iface.bridge}<span class="pill">pont {iface.bridge}</span>{/if}
					</div>
					<div class="addresses">
						{#if iface.addresses.length > 0}
							{#each iface.addresses as address (address)}
								<span class="address mono">{address}</span>
							{/each}
						{:else}
							<span class="muted">
								{container.running ? 'Aucune adresse' : 'Adresses inconnues : conteneur arrêté'}
							</span>
						{/if}
					</div>
					<dl class="props">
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
	.note {
		font-size: var(--text-sm);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--space-4);
	}
	li {
		display: grid;
		gap: var(--space-3);
	}
	li + li {
		padding-top: var(--space-4);
		border-top: 1px solid var(--border);
	}
	.head {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}
	.name {
		font-weight: 600;
	}
	.addresses {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		font-size: var(--text-sm);
	}
	.address {
		padding: 0.2rem 0.55rem;
		border-radius: 6px;
		background: color-mix(in srgb, var(--accent) 10%, var(--surface-2));
		border: 1px solid color-mix(in srgb, var(--accent) 22%, var(--border));
		user-select: all;
	}
</style>
