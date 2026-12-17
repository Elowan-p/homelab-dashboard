// Sous $lib/server : SvelteKit interdit de l'importer côté navigateur, le Partial envoyé au backend reste donc sur le serveur
import type {
	ContainerConfigDto,
	EditableContainerConfigDto,
	UpdateContainerConfigDto
} from '#lib/types.js';

const EDITABLE_KEYS = [
	'cores',
	'memoryMb',
	'swapMb',
	'onBoot',
	'description'
] as const satisfies readonly (keyof EditableContainerConfigDto)[];

export function editableConfig(config: ContainerConfigDto): EditableContainerConfigDto {
	const { cores, memoryMb, swapMb, onBoot, description } = config;
	return { cores, memoryMb, swapMb, onBoot, description };
}

// Seuls les champs qui diffèrent de la config actuelle : un champ non touché n'est jamais réécrit
export function diffConfig(
	current: EditableContainerConfigDto,
	next: EditableContainerConfigDto
): UpdateContainerConfigDto {
	const changes: UpdateContainerConfigDto = {};
	const copy = <K extends keyof EditableContainerConfigDto>(key: K) => {
		changes[key] = next[key];
	};
	for (const key of EDITABLE_KEYS) {
		if (next[key] !== current[key]) copy(key);
	}
	return changes;
}

export type ParsedConfigForm =
	{ ok: true; value: EditableContainerConfigDto } | { ok: false; message: string };

const integerField = (raw: FormDataEntryValue | null): number | null | undefined => {
	const text = typeof raw === 'string' ? raw.trim() : '';
	if (text === '') return null;
	return /^\d+$/.test(text) ? Number(text) : undefined;
};

// Les limites sont vérifiées par le backend ; ici, seulement la forme des valeurs.
// Le navigateur envoie les retours à la ligne d'un textarea en CRLF : ramenés en LF pour comparer avec Proxmox.
export function parseConfigForm(form: FormData): ParsedConfigForm {
	const cores = integerField(form.get('cores'));
	const memoryMb = integerField(form.get('memoryMb'));
	const swapMb = integerField(form.get('swapMb'));
	if (cores === undefined) return { ok: false, message: 'Cœurs : nombre entier attendu' };
	if (memoryMb == null) return { ok: false, message: 'Mémoire : nombre entier attendu' };
	if (swapMb == null) return { ok: false, message: 'Swap : nombre entier attendu' };

	const rawDescription = form.get('description');
	const description =
		typeof rawDescription === 'string' ? rawDescription.replace(/\r\n?/g, '\n').trim() : '';

	return {
		ok: true,
		value: {
			cores,
			memoryMb,
			swapMb,
			onBoot: form.get('onBoot') === 'on',
			description: description || null
		}
	};
}
