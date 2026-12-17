<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let submitting = $state(false);
</script>

<svelte:head>
	<title>Connexion · Homelab</title>
</svelte:head>

<section class="card login">
	<header>
		<p class="kicker">Homelab</p>
		<h1>Connexion</h1>
	</header>

	<form
		method="POST"
		use:enhance={() => {
			submitting = true;
			return async ({ update }) => {
				// Le mot de passe est vidé après un échec, l'identifiant est conservé
				await update();
				submitting = false;
			};
		}}
	>
		<label>
			<span>Identifiant</span>
			<input
				name="username"
				autocomplete="username"
				autocapitalize="none"
				spellcheck="false"
				required
				value={form?.username ?? ''}
			/>
		</label>
		<label>
			<span>Mot de passe</span>
			<input name="password" type="password" autocomplete="current-password" required />
		</label>

		{#if form?.message}
			<p class="error" role="alert">{form.message}</p>
		{/if}

		<button type="submit" disabled={submitting} aria-busy={submitting}>
			{submitting ? 'Connexion…' : 'Se connecter'}
		</button>
	</form>
</section>

<style>
	.login {
		width: 100%;
		max-width: 22rem;
		margin: var(--space-12) auto 0;
		gap: var(--space-5);
	}
	h1 {
		font-size: var(--text-xl);
	}

	form {
		display: grid;
		gap: var(--space-4);
	}
	label {
		display: grid;
		gap: var(--space-1);
		font-size: var(--text-sm);
		font-weight: 500;
	}
	input {
		font: inherit;
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius-sm);
		border: 1px solid var(--border);
		background: var(--bg);
		color: var(--text);
	}
	input:focus-visible {
		outline-offset: 0;
	}

	.error {
		font-size: var(--text-sm);
		color: var(--critical);
	}

	button {
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius-sm);
		border: 1px solid transparent;
		background: var(--accent);
		color: #fff;
		font-weight: 600;
		cursor: pointer;
	}
	button:hover:not(:disabled) {
		filter: brightness(1.1);
	}
	button:disabled {
		cursor: progress;
		opacity: 0.7;
	}
</style>
