<script lang="ts">
	import type { ContainerBadgeDto } from '#lib/types.js';

	let { container }: { container: ContainerBadgeDto } = $props();
</script>

<span class={['badge', { running: container.running }]}>
	<span class="dot" aria-hidden="true"></span>
	<span class="name">{container.name}</span>
	<span class="visually-hidden">{container.running ? '(en marche)' : '(arrêté)'}</span>
</span>

<style>
	.badge {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-width: 0;
	}

	.dot {
		flex: none;
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: var(--muted);
	}
	.running .dot {
		background: var(--ok);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--ok) 25%, transparent);
	}

	.name {
		font-weight: 500;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.badge:not(.running) .name {
		color: var(--muted);
	}
</style>
