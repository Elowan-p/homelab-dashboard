<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '#lib/ui/Icon.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let submitting = $state(false);
</script>

<svelte:head>
	<title>Connexion · Homelab</title>
</svelte:head>

<div class="login">
	<header>
		<span class="logo" aria-hidden="true"><Icon name="server" size="1.5rem" /></span>
		<h1>Homelab</h1>
		<p class="muted">Connectez-vous pour gérer votre serveur Proxmox.</p>
	</header>

	<form
		class="card"
		method="POST"
		use:enhance={() => {
			submitting = true;
			return async ({ update }) => {
				await update();
				submitting = false;
			};
		}}
	>
		<label class="field">
			<span>Identifiant</span>
			<span class="with-icon">
				<Icon name="user" />
				<input
					class="input"
					name="username"
					autocomplete="username"
					autocapitalize="none"
					spellcheck="false"
					required
					value={form?.username ?? ''}
				/>
			</span>
		</label>
		<label class="field">
			<span>Mot de passe</span>
			<span class="with-icon">
				<Icon name="lock" />
				<input
					class="input"
					name="password"
					type="password"
					autocomplete="current-password"
					required
				/>
			</span>
		</label>

		{#if form?.message}
			<p class="error" role="alert"><Icon name="circle-alert" /> {form.message}</p>
		{/if}

		<button
			type="submit"
			class="btn btn-primary submit"
			disabled={submitting}
			aria-busy={submitting}
		>
			{#if submitting}<span class="spinner" aria-hidden="true"></span>{/if}
			{submitting ? 'Connexion…' : 'Se connecter'}
		</button>
	</form>
</div>

<style>
	.login {
		width: 100%;
		max-width: 23rem;
		margin: 0 auto;
		display: grid;
		gap: var(--space-6);
	}
	header {
		display: grid;
		justify-items: center;
		gap: var(--space-2);
		text-align: center;
	}
	.logo {
		display: grid;
		place-items: center;
		width: 3.25rem;
		height: 3.25rem;
		margin-bottom: var(--space-2);
		border-radius: 14px;
		color: #fff;
		background: linear-gradient(135deg, var(--accent), var(--accent-strong) 60%, #8b5cf6);
		box-shadow: 0 10px 30px color-mix(in srgb, var(--accent) 35%, transparent);
	}
	h1 {
		font-size: var(--text-2xl);
		letter-spacing: -0.02em;
	}
	header p {
		font-size: var(--text-sm);
	}

	form {
		padding: var(--space-6);
		gap: var(--space-4);
	}
	.with-icon {
		position: relative;
		display: flex;
		align-items: center;
		color: var(--faint);
	}
	.with-icon :global(svg) {
		position: absolute;
		left: var(--space-3);
		pointer-events: none;
	}
	.with-icon input {
		padding-left: 2.25rem;
		font-weight: 400;
	}

	.error {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius-sm);
		font-size: var(--text-sm);
		color: var(--critical);
		background: color-mix(in srgb, var(--critical) 10%, transparent);
	}

	.submit {
		width: 100%;
		min-height: 2.625rem;
		margin-top: var(--space-1);
		font-size: var(--text-sm);
		font-weight: 600;
	}
</style>
