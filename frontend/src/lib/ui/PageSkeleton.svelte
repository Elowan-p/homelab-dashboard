<script lang="ts">
	import Skeleton from './Skeleton.svelte';

	interface Props {
		/** Route en cours de chargement (`navigating.to.route.id`). */
		routeId: string | null;
	}

	let { routeId }: Props = $props();

	/** Titres connus d'avance : affichés tels quels pour que l'en-tête ne saute pas. */
	const titles: Record<string, string> = {
		'/': 'Vue d’ensemble',
		'/conteneurs': 'Conteneurs',
		'/stockage': 'Stockage'
	};
	const title = $derived(routeId ? titles[routeId] : undefined);
</script>

{#snippet header(withMeta = true)}
	<header class="page-header">
		{#if title}
			<h1>{title}</h1>
		{:else}
			<Skeleton width="14rem" height="2.1rem" />
		{/if}
		{#if withMeta}<Skeleton width="min(22rem, 70%)" height="0.875rem" />{/if}
	</header>
{/snippet}

{#snippet tile()}
	<div class="tile">
		<div class="row">
			<Skeleton width="5.5rem" />
			<Skeleton width="1.75rem" height="1.75rem" radius="var(--radius-sm)" />
		</div>
		<Skeleton width="45%" height="1.9rem" />
		<Skeleton width="70%" />
	</div>
{/snippet}

{#snippet sectionTitle()}
	<div class="section-header">
		<Skeleton width="8rem" height="1.25rem" />
	</div>
{/snippet}

{#snippet containerCard()}
	<div class="block ct">
		<div class="row start">
			<Skeleton width="2rem" height="2rem" radius="10px" />
			<div class="stack">
				<Skeleton width="7rem" />
				<Skeleton width="5rem" height="0.75rem" />
			</div>
		</div>
		<Skeleton height="1.75rem" />
		<Skeleton height="0.5rem" radius="var(--radius-pill)" />
		<Skeleton height="0.5rem" radius="var(--radius-pill)" />
	</div>
{/snippet}

{#snippet storageItem(withPath = false)}
	<div class="block">
		<div class="row start">
			<Skeleton width="1.75rem" height="1.75rem" radius="var(--radius-sm)" />
			<div class="stack grow">
				<Skeleton width="6rem" />
				{#if withPath}<Skeleton width="9rem" height="0.75rem" />{/if}
			</div>
			<Skeleton width="3.5rem" height="1.25rem" radius="var(--radius-pill)" />
		</div>
		<Skeleton width="55%" />
		<Skeleton height="0.3125rem" radius="var(--radius-pill)" />
	</div>
{/snippet}

<div class="skeleton-page" aria-busy="true">
	<p class="visually-hidden" role="status">Chargement…</p>

	{#if routeId === '/'}
		{@render header()}
		<div class="tiles four">
			{#each { length: 4 }, i (i)}{@render tile()}{/each}
		</div>
		<section class="section">
			{@render sectionTitle()}
			<div class="grid cards">
				{#each { length: 6 }, i (i)}{@render containerCard()}{/each}
			</div>
		</section>
		<section class="section">
			{@render sectionTitle()}
			<div class="grid storages">
				{#each { length: 3 }, i (i)}{@render storageItem()}{/each}
			</div>
		</section>
	{:else if routeId === '/conteneurs'}
		{@render header()}
		<div class="card">
			<div class="row wrap">
				<Skeleton width="min(20rem, 100%)" height="2.375rem" radius="var(--radius-sm)" />
				<Skeleton width="16rem" height="2.25rem" radius="10px" />
			</div>
			<div class="rows">
				{#each { length: 6 }, i (i)}
					<div class="table-row">
						<div class="row start">
							<Skeleton width="2rem" height="2rem" radius="10px" />
							<div class="stack">
								<Skeleton width="8rem" />
								<Skeleton width="4rem" height="0.75rem" />
							</div>
						</div>
						<Skeleton height="0.5rem" radius="var(--radius-pill)" />
						<Skeleton height="0.5rem" radius="var(--radius-pill)" />
						<Skeleton width="4rem" />
					</div>
				{/each}
			</div>
		</div>
	{:else if routeId === '/conteneurs/[id=integer]'}
		<header class="page-header">
			<Skeleton width="10rem" />
			<div class="row wrap end">
				<div class="stack">
					<div class="row">
						<Skeleton width="12rem" height="2.1rem" />
						<Skeleton width="5.5rem" height="1.4rem" radius="var(--radius-pill)" />
					</div>
					<Skeleton width="18rem" />
				</div>
				<div class="row">
					<Skeleton width="6.5rem" height="2.25rem" radius="var(--radius-sm)" />
					<Skeleton width="6.5rem" height="2.25rem" radius="var(--radius-sm)" />
				</div>
			</div>
		</header>
		<div class="tiles four">
			{#each { length: 4 }, i (i)}{@render tile()}{/each}
		</div>
		<div class="card">
			<div class="row wrap">
				<Skeleton width="11rem" height="1.25rem" />
				<Skeleton width="15rem" height="2.1rem" radius="10px" />
			</div>
			<div class="grid charts">
				{#each { length: 3 }, i (i)}
					<div class="stack">
						<Skeleton width="6rem" />
						<Skeleton height="9rem" radius="var(--radius-sm)" />
					</div>
				{/each}
			</div>
		</div>
		<div class="grid two">
			<div class="card">
				<Skeleton width="9rem" height="1.25rem" />
				{#each { length: 4 }, i (i)}<Skeleton width={i % 2 ? '60%' : '85%'} />{/each}
			</div>
			<div class="card">
				<Skeleton width="9rem" height="1.25rem" />
				{#each { length: 6 }, i (i)}<Skeleton width={i % 2 ? '70%' : '90%'} />{/each}
			</div>
		</div>
	{:else if routeId === '/stockage'}
		{@render header()}
		<div class="tiles three">
			{#each { length: 3 }, i (i)}{@render tile()}{/each}
		</div>
		<section class="section">
			{@render sectionTitle()}
			<div class="grid storages-detail">
				{#each { length: 3 }, i (i)}{@render storageItem(true)}{/each}
			</div>
		</section>
		<section class="section">
			{@render sectionTitle()}
			<div class="grid disks">
				{#each { length: 2 }, i (i)}
					<div class="block disk">
						<div class="row start">
							<Skeleton width="2.25rem" height="2.25rem" radius="10px" />
							<div class="stack grow">
								<Skeleton width="10rem" />
								<Skeleton width="6rem" height="0.75rem" />
							</div>
						</div>
						<Skeleton height="0.5rem" radius="var(--radius-pill)" />
						<Skeleton width="65%" />
					</div>
				{/each}
			</div>
		</section>
	{:else}
		{@render header(false)}
		<div class="card">
			{#each { length: 4 }, i (i)}<Skeleton width={i % 2 ? '55%' : '80%'} />{/each}
		</div>
	{/if}
</div>

<style>
	.skeleton-page {
		display: grid;
		gap: inherit;
		align-content: start;
		min-width: 0;
	}

	.page-header {
		display: grid;
		gap: var(--space-3);
	}
	h1 {
		font-size: var(--text-2xl);
		font-weight: 650;
		letter-spacing: -0.02em;
		margin-bottom: calc(var(--space-1) - var(--space-3));
	}

	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-3);
		min-width: 0;
	}
	.row.start {
		justify-content: flex-start;
	}
	.row.end {
		align-items: flex-end;
	}
	.row.wrap {
		flex-wrap: wrap;
	}
	.stack {
		display: grid;
		gap: var(--space-2);
		min-width: 0;
	}
	.grow {
		flex: 1;
	}

	.tile,
	.block {
		display: grid;
		gap: var(--space-2);
		align-content: start;
		min-width: 0;
		padding: 0.875rem var(--space-5);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		box-shadow: var(--shadow-sm);
	}
	.block {
		padding: 0.875rem var(--space-4);
	}
	.block.ct {
		padding: var(--space-3) var(--space-4);
	}
	.block.disk {
		gap: var(--space-4);
		padding: var(--space-4) var(--space-5);
	}

	.tiles,
	.grid {
		display: grid;
		gap: var(--gap);
	}
	.tiles.four {
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}
	.tiles.three {
		grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
	}
	.cards {
		grid-template-columns: repeat(auto-fill, minmax(16.5rem, 1fr));
	}
	.storages {
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
	}
	.storages-detail {
		grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr));
	}
	.disks {
		grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr));
	}
	.charts {
		grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr));
		gap: var(--space-8);
	}
	.two {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		align-items: start;
	}

	.rows {
		display: grid;
	}
	.table-row {
		display: grid;
		grid-template-columns: minmax(10rem, 2fr) 1fr 1fr 5rem;
		align-items: center;
		gap: var(--space-5);
		padding: var(--space-3) 0;
		border-top: 1px solid var(--border);
	}

	@media (max-width: 72rem) {
		.tiles.four {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 60rem) {
		.two {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 40rem) {
		.table-row {
			grid-template-columns: minmax(0, 1fr) 5rem;
		}
		.table-row > :global(:nth-child(2)),
		.table-row > :global(:nth-child(3)) {
			display: none;
		}
	}
	@media (max-width: 30rem) {
		.tiles.four {
			gap: var(--space-3);
		}
	}
</style>
