<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ContainerSummaryDto } from '@homelab/shared';
	import type { SparklinePoint } from '#lib/metrics/history.js';
	import Sparkline from '#lib/metrics/Sparkline.svelte';
	import { formatBytes, formatPercent, formatUptime, usageRatio } from '#lib/ui/format.js';
	import Icon from '#lib/ui/Icon.svelte';
	import UsageBar from '#lib/ui/UsageBar.svelte';
	import ContainerActions from './ContainerActions.svelte';

	interface Props {
		container: ContainerSummaryDto;
		cpuHistory?: SparklinePoint[];
	}

	let { container, cpuHistory }: Props = $props();

	const href = $derived(resolve('/conteneurs/[id=integer]', { id: container.id }));
</script>

<article class={['ct', { stopped: !container.running }]} aria-labelledby="ct-{container.id}">
	<header>
		<span class="avatar" aria-hidden="true"><Icon name="box" /></span>
		<div class="title">
			<a id="ct-{container.id}" class="name" {href}>{container.name}</a>
			<span class="sub">
				<span class="num">CT {container.id}</span>
				·
				{#if container.running}
					<span class="state ok">
						<span class="dot"></span>{formatUptime(container.uptimeSeconds)}
					</span>
				{:else}
					<span class="state"><span class="dot"></span>Arrêté</span>
				{/if}
			</span>
		</div>
		<ContainerActions
			id={container.id}
			name={container.name}
			running={container.running}
			variant="compact"
		/>
	</header>

	{#if container.running}
		<div class="spark">
			{#if cpuHistory && cpuHistory.length > 1}
				<Sparkline points={cpuHistory} label="CPU de {container.name} sur la dernière heure" />
			{:else}
				<div class="spark-empty" aria-hidden="true"></div>
			{/if}
		</div>
		<div class="meters">
			<div class="meter">
				<span class="meter-label">CPU</span>
				<UsageBar
					compact
					label="CPU de {container.name}"
					ratio={container.cpuPercent / 100}
					detail={formatPercent(container.cpuPercent)}
				/>
			</div>
			<div class="meter">
				<span class="meter-label">RAM</span>
				<UsageBar
					compact
					label="Mémoire de {container.name}"
					ratio={usageRatio(container.memory)}
					detail={formatBytes(container.memory.usedBytes)}
				/>
			</div>
		</div>
	{:else}
		<p class="stopped-note">
			Hors ligne · {formatBytes(container.memory.totalBytes)} de mémoire allouée
		</p>
	{/if}
</article>

<style>
	.ct {
		position: relative;
		display: grid;
		gap: var(--space-2);
		align-content: start;
		min-width: 0;
		padding: var(--space-3) var(--space-4);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		box-shadow: var(--shadow-sm);
		transition:
			border-color 0.15s ease,
			background-color 0.15s ease;
	}
	.ct:hover {
		border-color: var(--border-strong);
	}
	.ct.stopped {
		background: color-mix(in srgb, var(--surface) 55%, var(--bg));
		box-shadow: none;
	}

	header {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		min-width: 0;
	}
	/* Les boutons restent cliquables par-dessus le lien qui couvre la carte. */
	header :global(form) {
		position: relative;
		z-index: 2;
		margin-left: auto;
	}
	.avatar {
		display: grid;
		place-items: center;
		flex: none;
		width: 2rem;
		height: 2rem;
		border-radius: 10px;
		background: color-mix(in srgb, var(--accent) 14%, var(--surface-2));
		color: var(--accent);
		font-size: 1.05rem;
	}
	.stopped .avatar {
		background: var(--surface-2);
		color: var(--faint);
	}
	.title {
		display: grid;
		min-width: 0;
	}
	.name {
		font-weight: 600;
		color: var(--text);
		text-decoration: none;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.name:hover {
		color: var(--accent);
	}
	.stopped .name {
		color: var(--muted);
	}
	.sub {
		display: flex;
		align-items: center;
		gap: var(--space-1);
		font-size: var(--text-xs);
		color: var(--faint);
		white-space: nowrap;
	}
	.state {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		color: var(--muted);
	}
	.state .dot {
		width: 0.375rem;
		height: 0.375rem;
		color: var(--faint);
	}
	.state.ok .dot {
		color: var(--ok);
	}

	.spark {
		--sparkline-height: 2rem;
		margin-inline: calc(-1 * var(--space-1));
	}
	.spark-empty {
		height: var(--sparkline-height);
		border-bottom: 1px dashed var(--border);
	}

	.meters {
		display: grid;
		gap: var(--space-2);
	}
	.meter {
		display: grid;
		grid-template-columns: 2.25rem minmax(0, 1fr);
		align-items: center;
	}
	.meter-label {
		font-size: 0.6875rem;
		font-weight: 600;
		letter-spacing: 0.05em;
		color: var(--faint);
	}

	.stopped-note {
		font-size: var(--text-sm);
		color: var(--faint);
	}

	/* Le lien du nom couvre toute la carte. */
	.name::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
		border-radius: var(--radius-lg);
	}
</style>
