import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { formatRate } from '#lib/format.js';
import MetricChart from './MetricChart.svelte';

const MINUTE = 60_000;
const end = new Date(2026, 11, 17, 10, 0).getTime();
const start = end - 60 * MINUTE;
// Une mesure par minute, avec un trou de 10 minutes (conteneur arrêté) au milieu
const times = Array.from({ length: 60 }, (_, i) => start + (i + 1) * MINUTE).filter(
	(t) => t < start + 25 * MINUTE || t >= start + 35 * MINUTE
);

const props = {
	title: 'Réseau',
	times,
	series: [
		{
			label: 'Entrant',
			color: 'var(--series-1)',
			values: times.map((_, i) => 40_000 + 30_000 * Math.sin(i / 5))
		},
		{
			label: 'Sortant',
			color: 'var(--series-2)',
			values: times.map((_, i) => 10_000 + 8_000 * Math.cos(i / 7))
		}
	],
	yMax: 100 * 1024,
	start,
	end,
	timeframe: 'hour' as const,
	formatValue: formatRate
};

describe('MetricChart', () => {
	it('se parcourt au clavier, point par point', async () => {
		await render(MetricChart, props);
		const slider = page.getByRole('slider');

		await userEvent.click(slider);
		await userEvent.keyboard('{End}');
		await expect.element(slider).toHaveAttribute('aria-valuenow', String(times.length - 1));

		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(slider).toHaveAttribute('aria-valuenow', String(times.length - 2));
		// Lu par les lecteurs d'écran à chaque déplacement : heure, puis chaque série et sa valeur
		await expect
			.poll(() => slider.element().getAttribute('aria-valuetext'))
			.toMatch(/^09:59 : Entrant .*, Sortant .*Ko\/s$/);

		await userEvent.keyboard('{Home}');
		await expect.element(slider).toHaveAttribute('aria-valuenow', '0');
	});

	it('nomme chaque série dans une légende et donne les valeurs en tableau', async () => {
		await render(MetricChart, props);

		await expect.element(page.getByRole('listitem').filter({ hasText: 'Entrant' })).toBeVisible();
		await expect.element(page.getByRole('listitem').filter({ hasText: 'Sortant' })).toBeVisible();
		await userEvent.click(page.getByText('Valeurs mesurées'));
		// Une ligne d'en-tête et une par mesure
		await expect.poll(() => page.getByRole('row').elements()).toHaveLength(times.length + 1);
	});

	it('annonce l’absence de mesure plutôt qu’un cadre vide', async () => {
		await render(MetricChart, { ...props, times: [], series: [] });

		await expect.element(page.getByText('Aucune mesure sur cette période.')).toBeVisible();
	});
});
