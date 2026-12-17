<script lang="ts">
	import { applyAction, enhance, type SubmitFunction } from '$app/forms';
	import { invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { confirm, type ConfirmRequest } from '#lib/ui/confirm.svelte.js';
	import Icon from '#lib/ui/Icon.svelte';
	import type { IconName } from '#lib/ui/icons.js';
	import { notify } from '#lib/ui/notifications.svelte.js';
	import { waitForTask } from '#lib/containers/tasks.js';
	import { allowedActions, isContainerAction, type ContainerAction } from '@homelab/shared';

	interface Props {
		id: number;
		name: string;
		running: boolean;
		/**
		 * `full` : boutons avec libellé (page du conteneur).
		 * `compact` : icônes seules, sans « Forcer l'arrêt » (listes).
		 */
		variant?: 'full' | 'compact';
	}

	let { id, name, running, variant = 'full' }: Props = $props();

	const LABELS: Record<
		ContainerAction,
		{ label: string; busy: string; done: string; icon: IconName; style: string }
	> = {
		start: {
			label: 'Démarrer',
			busy: 'Démarrage…',
			done: 'a démarré',
			icon: 'play',
			style: 'btn-success'
		},
		reboot: {
			label: 'Redémarrer',
			busy: 'Redémarrage…',
			done: 'a redémarré',
			icon: 'restart',
			style: ''
		},
		shutdown: {
			label: 'Éteindre',
			busy: 'Extinction…',
			done: 's’est éteint',
			icon: 'power',
			style: ''
		},
		stop: {
			label: 'Forcer l’arrêt',
			busy: 'Arrêt…',
			done: 'est arrêté',
			icon: 'stop',
			style: 'btn-danger'
		}
	};

	/** Ordre d'affichage : l'action la plus courante d'abord, la plus brutale en dernier. */
	const ORDER: ContainerAction[] = ['start', 'reboot', 'shutdown', 'stop'];

	function confirmation(action: ContainerAction): ConfirmRequest | null {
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
					confirmLabel: 'Redémarrer',
					tone: 'primary'
				};
			case 'start':
				return null;
		}
	}

	let pending = $state<ContainerAction | null>(null);
	const shown = $derived(
		ORDER.filter(
			(action) =>
				allowedActions(running).includes(action) && !(variant === 'compact' && action === 'stop')
		)
	);
	const formAction = $derived(`${resolve('/conteneurs/[id=integer]', { id })}?/power`);

	const submit: SubmitFunction<{ taskId: string }, { message: string }> = async ({
		formData,
		cancel
	}) => {
		const action = formData.get('action');
		if (pending || !isContainerAction(action)) return cancel();

		const question = confirmation(action);
		if (question && !(await confirm(question))) return cancel();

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
</script>

<form method="POST" action={formAction} use:enhance={submit} class={['actions', variant]}>
	{#each shown as action (action)}
		{@const meta = LABELS[action]}
		{@const busy = pending === action}
		{#if variant === 'compact'}
			<button
				name="action"
				value={action}
				class={['btn btn-icon btn-sm', action === 'start' ? 'btn-success' : 'btn-ghost']}
				disabled={pending !== null}
				aria-busy={busy}
				aria-label="{busy ? meta.busy : meta.label} {name}"
				title={meta.label}
			>
				{#if busy}<span class="spinner" aria-hidden="true"></span>{:else}<Icon
						name={meta.icon}
					/>{/if}
			</button>
		{:else}
			<button
				name="action"
				value={action}
				class={['btn', meta.style]}
				disabled={pending !== null}
				aria-busy={busy}
			>
				{#if busy}<span class="spinner" aria-hidden="true"></span>{:else}<Icon
						name={meta.icon}
					/>{/if}
				{busy ? meta.busy : meta.label}
			</button>
		{/if}
	{/each}
</form>

<style>
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
	}
	.actions.compact {
		flex-wrap: nowrap;
		gap: 2px;
	}
</style>
