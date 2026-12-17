<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	interface Props {
		title: string;
		/** Ligne d'explication sous le titre. */
		description?: string;
		/** Lien de retour vers la page parente (fil d'Ariane). */
		parent?: { href: string; label: string };
		/** Contenu ajouté à droite du titre (badges…). */
		badges?: Snippet;
		/** Ligne libre sous le titre, à la place de `description`. */
		meta?: Snippet;
		/** Boutons d'action, alignés à droite. */
		actions?: Snippet;
	}

	let { title, description, parent, badges, meta, actions }: Props = $props();
</script>

<header class="page-header">
	{#if parent}
		<nav aria-label="Fil d’Ariane" class="crumbs">
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- lien déjà résolu par la page appelante -->
			<a href={parent.href}>{parent.label}</a>
			<Icon name="chevron-right" />
			<span aria-current="page">{title}</span>
		</nav>
	{/if}
	<div class="row">
		<div class="titles">
			<div class="title-line">
				<h1>{title}</h1>
				{@render badges?.()}
			</div>
			{#if meta}
				<div class="meta">{@render meta()}</div>
			{:else if description}
				<p class="meta">{description}</p>
			{/if}
		</div>
		{#if actions}<div class="actions">{@render actions()}</div>{/if}
	</div>
</header>

<style>
	.page-header {
		display: grid;
		gap: var(--space-3);
	}
	.crumbs {
		display: flex;
		align-items: center;
		gap: var(--space-1);
		font-size: var(--text-sm);
		color: var(--faint);
		min-width: 0;
	}
	.crumbs a {
		color: var(--muted);
		text-decoration: none;
	}
	.crumbs a:hover {
		color: var(--text);
		text-decoration: underline;
	}
	.crumbs span {
		color: var(--muted);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: flex-end;
		gap: var(--space-4);
	}
	.titles {
		display: grid;
		gap: var(--space-1);
		min-width: 0;
	}
	.title-line {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-3);
	}
	h1 {
		font-size: var(--text-2xl);
		font-weight: 650;
		letter-spacing: -0.02em;
		overflow-wrap: anywhere;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-1) var(--space-3);
		color: var(--muted);
		font-size: var(--text-sm);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
	}
</style>
