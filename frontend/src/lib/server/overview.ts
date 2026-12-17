import { API_URL } from '$app/env/private';
import type { ServerLoadEvent } from '@sveltejs/kit';
import { toSparkline } from '#lib/metrics.js';
import type { SparklinePointDto } from '#lib/types.js';
import { getContainerMetrics, getNodeMetrics, getProxmoxOverview } from './proxmox.js';

type OverviewEvent = Pick<ServerLoadEvent, 'fetch' | 'depends'>;

export async function loadOverview({ fetch, depends }: OverviewEvent) {
	depends('app:proxmox');

	return {
		proxmox: await getProxmoxOverview(fetch, API_URL),
		fetchedAt: new Date().toISOString()
	};
}

export interface CpuHistory {
	/** null si l'historique du nœud n'a pas pu être lu : la carte s'affiche sans courbe */
	node: SparklinePointDto[] | null;
	/** Par id de conteneur en marche ; un conteneur absent n'a simplement pas de courbe */
	containers: Record<number, SparklinePointDto[]>;
}

/**
 * Vue d'ensemble et courbes CPU de la dernière heure, pour la page d'accueil.
 * Les courbes sont un plus : leur échec ne bloque jamais la page.
 */
export async function loadOverviewWithHistory(event: OverviewEvent) {
	const { fetch } = event;
	const [overview, node] = await Promise.all([
		loadOverview(event),
		getNodeMetrics(fetch, API_URL, 'hour')
	]);

	// Un conteneur arrêté n'a pas de mesure récente : inutile de demander son historique
	const running = overview.proxmox.online
		? overview.proxmox.data.containers.filter((c) => c.running)
		: [];
	const containers = await Promise.all(
		running.map((c) => getContainerMetrics(fetch, API_URL, c.id, 'hour'))
	);

	const cpuHistory: CpuHistory = {
		node: node.online ? toSparkline(node.data) : null,
		containers: Object.fromEntries(
			running.flatMap((c, i) => {
				const result = containers[i];
				return result.online ? [[c.id, toSparkline(result.data)]] : [];
			})
		)
	};

	return { ...overview, cpuHistory };
}
