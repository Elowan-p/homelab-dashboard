<script lang="ts">
	import { applyAction, enhance, type SubmitFunction } from '$app/forms';
	import { invalidate } from '$app/navigation';
	import Icon from '#lib/ui/Icon.svelte';
	import { notify } from '#lib/ui/notifications.svelte.js';
	import { CONTAINER_CONFIG_LIMITS as LIMITS, type ContainerConfigDto } from '@homelab/shared';

	let { name, config, onclose }: { name: string; config: ContainerConfigDto; onclose: () => void } =
		$props();

	let saving = $state(false);
	let error = $state<string | null>(null);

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
				notify('error', 'Session expirée : reconnectez-vous');
				await applyAction(result);
			}
		};
	};
</script>

<form method="POST" action="?/config" use:enhance={submit}>
	<div class="fields">
		<label class="field">
			<span>Cœurs</span>
			<input
				class="input"
				name="cores"
				type="number"
				inputmode="numeric"
				min={LIMITS.cores.min}
				max={LIMITS.cores.max}
				step="1"
				placeholder="Tous"
				value={config.cores ?? ''}
			/>
			<small>Vide : tous ceux de l’hôte</small>
		</label>

		<label class="field">
			<span>Mémoire (Mo)</span>
			<input
				class="input"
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

		<label class="field">
			<span>Swap (Mo)</span>
			<input
				class="input"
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

	<label class="toggle">
		<input name="onBoot" type="checkbox" checked={config.onBoot} />
		<span class="switch" aria-hidden="true"></span>
		<span>
			Démarrer avec l’hôte
			<small>Le conteneur se lance au démarrage de Proxmox.</small>
		</span>
	</label>

	<label class="field">
		<span>Notes</span>
		<textarea
			class="input"
			name="description"
			rows="4"
			maxlength={LIMITS.descriptionMaxLength}
			value={config.description ?? ''}></textarea>
	</label>

	<p class="hint">
		<Icon name="info" /> Appliqué tout de suite, même si le conteneur est en marche.
	</p>

	{#if error}
		<p class="error" role="alert"><Icon name="circle-alert" /> {error}</p>
	{/if}

	<div class="buttons">
		<button type="button" class="btn" onclick={onclose} disabled={saving}>Annuler</button>
		<button type="submit" class="btn btn-primary" disabled={saving} aria-busy={saving}>
			{#if saving}<span class="spinner" aria-hidden="true"></span>{:else}<Icon name="check" />{/if}
			{saving ? 'Enregistrement…' : 'Enregistrer'}
		</button>
	</div>
</form>

<style>
	form {
		display: grid;
		gap: var(--space-5);
	}
	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr));
		gap: var(--space-3);
	}
	textarea {
		resize: vertical;
		font-weight: 400;
	}

	.toggle {
		display: flex;
		align-items: flex-start;
		gap: var(--space-3);
		font-size: var(--text-sm);
		font-weight: 500;
		cursor: pointer;
	}
	.toggle small {
		display: block;
		font-size: var(--text-xs);
		font-weight: 400;
		color: var(--muted);
	}
	.toggle input {
		position: absolute;
		opacity: 0;
		width: 1px;
		height: 1px;
	}
	.switch {
		position: relative;
		flex: none;
		width: 2.25rem;
		height: 1.25rem;
		margin-top: 0.1rem;
		border-radius: var(--radius-pill);
		background: var(--track);
		border: 1px solid var(--border-strong);
		transition: background-color 0.15s ease;
	}
	.switch::after {
		content: '';
		position: absolute;
		top: 2px;
		left: 2px;
		width: 0.875rem;
		height: 0.875rem;
		border-radius: 50%;
		background: var(--text);
		transition: transform 0.15s ease;
	}
	.toggle input:checked + .switch {
		background: var(--accent-strong);
		border-color: transparent;
	}
	.toggle input:checked + .switch::after {
		transform: translateX(1rem);
		background: #fff;
	}
	.toggle input:focus-visible + .switch {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	.hint,
	.error {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		font-size: var(--text-xs);
		color: var(--muted);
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
</style>
