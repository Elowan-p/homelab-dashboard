<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		/** Petit texte au-dessus du titre */
		kicker?: string;
		/** Contenu à droite du titre (état, actions) */
		aside?: Snippet;
		/** Lien de retour, au-dessus de tout */
		back?: Snippet;
	}

	let { title, kicker, aside, back }: Props = $props();
</script>

<header class="page-header">
	{#if back}
		<div class="back">{@render back()}</div>
	{/if}
	<div class="row">
		<div>
			{#if kicker}<p class="kicker">{kicker}</p>{/if}
			<h1>{title}</h1>
		</div>
		{#if aside}<div class="aside">{@render aside()}</div>{/if}
	</div>
</header>

<style>
	.page-header {
		display: grid;
		gap: var(--space-3);
	}
	.back {
		font-size: var(--text-sm);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: flex-end;
		gap: var(--space-2) var(--space-4);
	}
	.kicker {
		margin-bottom: var(--space-1);
	}
	h1 {
		font-size: var(--text-2xl);
		letter-spacing: -0.01em;
		overflow-wrap: anywhere;
	}
	.aside {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-4);
	}
</style>
