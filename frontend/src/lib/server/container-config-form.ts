/**
 * Formulaire de modification de la configuration d'un conteneur : lecture,
 * validation et calcul des seuls champs modifiés.
 *
 * @packageDocumentation
 */
import type {
	ContainerConfigDto,
	EditableContainerConfigDto,
	UpdateContainerConfigDto
} from '@homelab/shared';

/** Champs modifiables ; `satisfies` vérifie que ce sont bien des clés du DTO. */
const EDITABLE_KEYS = [
	'cores',
	'memoryMb',
	'swapMb',
	'onBoot',
	'description'
] as const satisfies readonly (keyof EditableContainerConfigDto)[];

/** Extrait les champs modifiables de la configuration complète. */
export function editableConfig(config: ContainerConfigDto): EditableContainerConfigDto {
	const { cores, memoryMb, swapMb, onBoot, description } = config;
	return { cores, memoryMb, swapMb, onBoot, description };
}

/**
 * Compare deux configurations et ne garde que les champs modifiés, pour ne
 * pas renvoyer à Proxmox des valeurs inchangées.
 *
 * @param current - Configuration actuelle.
 * @param next - Configuration saisie.
 * @returns Les champs qui diffèrent ; un objet vide si rien n'a changé.
 */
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

/** Résultat de la lecture du formulaire : la configuration, ou un message d'erreur. */
export type ParsedConfigForm =
	{ ok: true; value: EditableContainerConfigDto } | { ok: false; message: string };

/**
 * Lit un champ numérique : `null` s'il est vide, `undefined` s'il ne contient
 * pas un entier positif.
 */
const integerField = (raw: FormDataEntryValue | null): number | null | undefined => {
	const text = typeof raw === 'string' ? raw.trim() : '';
	if (text === '') return null;
	return /^\d+$/.test(text) ? Number(text) : undefined;
};

/**
 * Lit et vérifie le formulaire. Un nombre de cœurs vide signifie « tous les
 * cœurs de l'hôte » ; la mémoire et le swap sont obligatoires. Les bornes sont
 * vérifiées par le backend.
 *
 * @param form - Données envoyées par le formulaire.
 */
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
