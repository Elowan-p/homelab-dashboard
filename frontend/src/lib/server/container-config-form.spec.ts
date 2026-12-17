import { describe, expect, it } from 'vitest';
import type { EditableContainerConfigDto } from '@homelab/shared';
import { diffConfig, parseConfigForm } from './container-config-form.js';

const current: EditableContainerConfigDto = {
	cores: 2,
	memoryMb: 1024,
	swapMb: 512,
	onBoot: true,
	description: 'Serveur multimédia'
};

describe('diffConfig', () => {
	it('ne renvoie rien quand aucun champ ne change', () => {
		expect(diffConfig(current, { ...current })).toEqual({});
	});

	it('ne renvoie que les champs modifiés', () => {
		expect(diffConfig(current, { ...current, memoryMb: 2048, onBoot: false })).toEqual({
			memoryMb: 2048,
			onBoot: false
		});
	});

	it('garde un passage à null : tous les cœurs, notes effacées', () => {
		expect(diffConfig(current, { ...current, cores: null, description: null })).toEqual({
			cores: null,
			description: null
		});
	});

	it('distingue 0 d’une valeur absente', () => {
		expect(diffConfig(current, { ...current, swapMb: 0 })).toEqual({ swapMb: 0 });
	});
});

describe('parseConfigForm', () => {
	const form = (fields: Record<string, string>) => {
		const data = new FormData();
		for (const [key, value] of Object.entries(fields)) data.set(key, value);
		return data;
	};

	it('lit un formulaire inchangé à l’identique de la config, retours à la ligne compris', () => {
		const parsed = parseConfigForm(
			form({
				cores: '2',
				memoryMb: '1024',
				swapMb: '512',
				onBoot: 'on',
				description: 'Ligne 1\r\nLigne 2\r\n'
			})
		);

		expect(parsed).toEqual({
			ok: true,
			value: { ...current, description: 'Ligne 1\nLigne 2' }
		});
		expect(
			parsed.ok && diffConfig({ ...current, description: 'Ligne 1\nLigne 2' }, parsed.value)
		).toEqual({});
	});

	it('lit les champs vides : tous les cœurs, sans notes, case décochée', () => {
		expect(
			parseConfigForm(form({ cores: '', memoryMb: '1024', swapMb: '0', description: '  ' }))
		).toEqual({
			ok: true,
			value: { cores: null, memoryMb: 1024, swapMb: 0, onBoot: false, description: null }
		});
	});

	it('refuse une valeur qui n’est pas un entier', () => {
		expect(parseConfigForm(form({ cores: '1.5', memoryMb: '1024', swapMb: '0' }))).toEqual({
			ok: false,
			message: 'Cœurs : nombre entier attendu'
		});
		expect(parseConfigForm(form({ cores: '', memoryMb: '', swapMb: '0' }))).toMatchObject({
			ok: false
		});
	});
});
