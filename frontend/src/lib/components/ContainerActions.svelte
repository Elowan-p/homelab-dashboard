<script lang="ts">
	import { applyAction, enhance, type SubmitFunction } from '$app/forms';
	import { invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { notify } from '#lib/notifications.svelte.js';
	import { waitForTask } from '#lib/tasks.js';
	import {
		allowedActions,
		CONTAINER_ACTIONS,
		isContainerAction,
		type ContainerAction
	} from '#lib/types.js';
	import ConfirmDialog from './ConfirmDialog.svelte';

	let { name, running }: { name: string; running: boolean } = $props();

	const LABELS: Record<ContainerAction, { label: string; busy: string; done: string }> = {
		start: { label: 'Démarrer', busy: 'Démarrage…', done: 'a démarré' },
		shutdown: { label: 'Éteindre', busy: 'Extinction…', done: 's’est éteint' },
		stop: { label: 'Forcer l’arrêt', busy: 'Arrêt…', done: 'est arrêté' },
		reboot: { label: 'Redémarrer', busy: 'Redémarrage…', done: 'a redémarré' }
	};

	type Question = { title: string; message: string; confirmLabel: string };

	// Tout ce qui coupe les services du conteneur passe par une confirmation
	function confirmation(action: ContainerAction): Question | null {
		switch (action) {
			case 'shutdown':
				return {
					title: `Éteindre ${name} ?`,
					message:
						'Le conteneur s’arrête proprement : ses services sont coupés jusqu’au prochain démarrage.',
					confirmLabel: 'Éteindre'
				};
			case 'stop':
				return {
					title: `Forcer l’arrêt de ${name} ?`,
					message:
						'C’est comme débrancher la prise : les données pas encore écrites sur le disque peuvent être perdues. Préférez « Éteindre » si le conteneur répond.',
					confirmLabel: 'Forcer l’arrêt'
				};
			case 'reboot':
				return {
					title: `Redémarrer ${name} ?`,
					message: 'Ses services seront coupés le temps du redémarrage.',
					confirmLabel: 'Redémarrer'
				};
			case 'start':
				return null;
		}
	}

	// Typé à la main : ESLint ne lit pas les fonctions exportées par un composant .svelte
	let dialog = $state<{ ask: (question: Question) => Promise<boolean> }>();
	let pending = $state<ContainerAction | null>(null);
	const allowed = $derived(allowedActions(running));

	const submit: SubmitFunction<{ taskId: string }, { message: string }> = async ({
		formData,
		cancel
	}) => {
		const action = formData.get('action');
		if (pending || !isContainerAction(action)) return cancel();

		const question = confirmation(action);
		if (question && !(await dialog?.ask(question))) return cancel();

		pending = action;
		return async ({ result }) => {
			try {
				if (result.type === 'success' && result.data) {
					await follow(action, result.data.taskId);
				} else if (result.type === 'failure') {
					notify('error', result.data?.message ?? `L’action a échoué (erreur ${result.status})`);
				} else if (result.type === 'error') {
					notify('error', result.error.message);
				} else if (result.type === 'redirect') {
					// Session expirée : le serveur renvoie vers la page de connexion
					notify('error', 'Session expirée : reconnectez-vous');
					await applyAction(result);
					return;
				}
			} finally {
				pending = null;
			}
			await invalidate('app:proxmox');
		};
	};

	async function follow(action: ContainerAction, taskId: string) {
		// resolve() n'encode pas les paramètres : l'UPID contient des « : » et parfois un « @ »
		const url = resolve('/taches/[taskId]', { taskId: encodeURIComponent(taskId) });
		const outcome = await waitForTask(fetch, url);

		if (outcome.state === 'ok') {
			notify('success', `${name} ${LABELS[action].done}.`);
		} else if (outcome.state === 'error') {
			notify('error', `${LABELS[action].label} ${name} : échec. ${outcome.message}`);
		} else {
			notify('info', `${LABELS[action].label} ${name} : toujours en cours côté Proxmox.`);
		}
	}

	const reason = (action: ContainerAction) =>
		allowed.includes(action)
			? undefined
			: running
				? 'Le conteneur est déjà démarré'
				: 'Le conteneur est arrêté';
</script>

<!-- Sans action="" : le formulaire vise l'action par défaut de la page courante -->
<form method="POST" use:enhance={submit} class="actions">
	{#each CONTAINER_ACTIONS as action (action)}
		<button
			name="action"
			value={action}
			class={[action, { busy: pending === action }]}
			disabled={pending !== null || !allowed.includes(action)}
			aria-busy={pending === action}
			title={reason(action)}
		>
			{#if pending === action}<span class="spinner" aria-hidden="true"></span>{/if}
			{pending === action ? LABELS[action].busy : LABELS[action].label}
		</button>
	{/each}
</form>

<ConfirmDialog bind:this={dialog} />

<style>
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}
	button {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		padding: var(--space-1) var(--space-3);
		border-radius: var(--radius-sm);
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--text);
		font-size: var(--text-sm);
		cursor: pointer;
	}
	button:hover:not(:disabled) {
		background: var(--surface-2);
	}
	button:disabled {
		cursor: not-allowed;
		opacity: 0.45;
	}
	button.busy {
		cursor: progress;
		opacity: 1;
		color: var(--muted);
	}
	.start:not(:disabled) {
		color: var(--ok);
		border-color: color-mix(in srgb, var(--ok) 45%, var(--border));
	}
	.stop:not(:disabled) {
		color: var(--critical);
		border-color: color-mix(in srgb, var(--critical) 45%, var(--border));
	}
	.spinner {
		width: 0.85em;
		height: 0.85em;
		border: 2px solid currentColor;
		border-right-color: transparent;
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
</style>
