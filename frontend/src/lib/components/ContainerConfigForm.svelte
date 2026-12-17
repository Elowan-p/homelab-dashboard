<script lang="ts">
	import { applyAction, enhance, type SubmitFunction } from '$app/forms';
	import { invalidate } from '$app/navigation';
	import { notify } from '#lib/notifications.svelte.js';
	import { CONTAINER_CONFIG_LIMITS as LIMITS, type ContainerConfigDto } from '#lib/types.js';

	let { name, config, onclose }: { name: string; config: ContainerConfigDto; onclose: () => void } =
		$props();

	let saving = $state(false);
	let error = $state<string | null>(null);

	// Tous les champs partent au serveur SvelteKit, qui ne transmet au backend que ceux qui ont changé
	const submit: SubmitFunction<{ saved: boolean }, { message: string }> = ({ cancel }) => {
		if (saving) return cancel();
		saving = true;
		error = null;

		return async ({ result }) => {
			saving = false;
			if (result.type === 'success') {
				notify(
					result.data?.saved ? 'success' : 'info',
					result.data?.saved
						? `Configuration de ${name} enregistrée.`
						: 'Aucune modification à enregistrer.'
				);
				await invalidate('app:proxmox');
				onclose();
			} else if (result.type === 'failure') {
				error = result.data?.message ?? `L’enregistrement a échoué (erreur ${result.status})`;
			} else if (result.type === 'error') {
				error = result.error.message;
			} else if (result.type === 'redirect') {
				// Session expirée : le serveur renvoie vers la page de connexion
				notify('error', 'Session expirée : reconnectez-vous');
				await applyAction(result);
			}
		};
	};
</script>

<form method="POST" action="?/config" use:enhance={submit}>
	<div class="fields">
		<label>
			<span>Cœurs</span>
			<input
				name="cores"
				type="number"
				inputmode="numeric"
				min={LIMITS.cores.min}
				max={LIMITS.cores.max}
				step="1"
				placeholder="Tous"
				value={config.cores ?? ''}
			/>
			<small class="muted">Vide : tous ceux de l’hôte</small>
		</label>

		<label>
			<span>Mémoire (Mo)</span>
			<input
				name="memoryMb"
				type="number"
				inputmode="numeric"
				min={LIMITS.memoryMb.min}
				max={LIMITS.memoryMb.max}
				step="1"
				required
				value={config.memoryMb}
			/>
		</label>

		<label>
			<span>Swap (Mo)</span>
			<input
				name="swapMb"
				type="number"
				inputmode="numeric"
				min={LIMITS.swapMb.min}
				max={LIMITS.swapMb.max}
				step="1"
				required
				value={config.swapMb}
			/>
		</label>
	</div>

	<label class="checkbox">
		<input name="onBoot" type="checkbox" checked={config.onBoot} />
		<span>Démarrer avec l’hôte</span>
	</label>

	<label>
		<span>Notes</span>
		<textarea
			name="description"
			rows="4"
			maxlength={LIMITS.descriptionMaxLength}
			value={config.description ?? ''}></textarea>
	</label>

	<p class="muted hint">Appliqué tout de suite, même si le conteneur est en marche.</p>

	{#if error}
		<p class="error" role="alert">{error}</p>
	{/if}

	<div class="buttons">
		<button type="button" class="secondary" onclick={onclose} disabled={saving}>Annuler</button>
		<button type="submit" class="primary" disabled={saving} aria-busy={saving}>
			{saving ? 'Enregistrement…' : 'Enregistrer'}
		</button>
	</div>
</form>

<style>
	form {
		display: grid;
		gap: var(--space-4);
	}
	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr));
		gap: var(--space-3);
	}
	label {
		display: grid;
		gap: var(--space-1);
		align-content: start;
		font-size: var(--text-sm);
		font-weight: 500;
	}
	label.checkbox {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}
	small,
	.hint {
		font-size: var(--text-xs);
		font-weight: 400;
	}
	input:not([type='checkbox']),
	textarea {
		font: inherit;
		font-weight: 400;
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius-sm);
		border: 1px solid var(--border);
		background: var(--bg);
		color: var(--text);
		min-width: 0;
	}
	textarea {
		resize: vertical;
	}
	input:focus-visible,
	textarea:focus-visible {
		outline-offset: 0;
	}
	input:user-invalid {
		border-color: var(--critical);
	}
	.error {
		font-size: var(--text-sm);
		color: var(--critical);
	}
	.buttons {
		display: flex;
		justify-content: flex-end;
		gap: var(--space-2);
	}
	button {
		padding: var(--space-1) var(--space-3);
		border-radius: var(--radius-sm);
		border: 1px solid var(--border);
		font-size: var(--text-sm);
		cursor: pointer;
	}
	button:disabled {
		cursor: progress;
		opacity: 0.7;
	}
	.secondary {
		background: var(--surface);
		color: var(--text);
	}
	.secondary:hover:not(:disabled) {
		background: var(--surface-2);
	}
	.primary {
		border-color: transparent;
		background: var(--accent);
		color: #fff;
		font-weight: 600;
	}
	.primary:hover:not(:disabled) {
		filter: brightness(1.1);
	}
</style>
