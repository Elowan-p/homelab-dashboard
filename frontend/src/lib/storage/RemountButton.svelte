<script lang="ts">
	import { invalidate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { confirm } from '#lib/ui/confirm.svelte.js';
	import Icon from '#lib/ui/Icon.svelte';
	import { notify } from '#lib/ui/notifications.svelte.js';
	import { requestRemount } from './remount.js';

	let { name, path }: { name: string; path: string | null } = $props();

	let pending = $state(false);

	async function remount() {
		if (pending) return;
		const confirmed = await confirm({
			title: `Remonter ${name} ?`,
			message: `Le dashboard demande à l’hôte de monter ${path ?? 'ce disque'}. Les conteneurs démarrés pendant que le disque était absent peuvent encore voir un dossier vide : redémarrez-les ensuite.`,
			confirmLabel: 'Remonter',
			tone: 'primary'
		});
		if (!confirmed) return;

		pending = true;
		try {
			const outcome = await requestRemount(
				fetch,
				resolve('/stockage/[name]/remonter', { name: encodeURIComponent(name) })
			);
			if (outcome.ok) {
				notify('success', `${name} est remonté.`);
			} else {
				notify('error', `${name} : ${outcome.message}`);
			}
		} finally {
			pending = false;
		}
		await invalidate('app:proxmox');
	}
</script>

<button
	type="button"
	class="btn btn-danger btn-sm"
	onclick={remount}
	disabled={pending}
	aria-busy={pending}
>
	{#if pending}<span class="spinner" aria-hidden="true"></span>{:else}<Icon name="plug" />{/if}
	{pending ? 'Remontage…' : 'Remonter'}<span class="visually-hidden">{` ${name}`}</span>
</button>
