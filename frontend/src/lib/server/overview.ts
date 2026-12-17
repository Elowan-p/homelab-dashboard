/**
 * Chargement de la vue d'ensemble, partagé par la page d'accueil et la liste
 * des conteneurs.
 *
 * @packageDocumentation
 */
import type { ServerLoadEvent } from '@sveltejs/kit';
import { toSparkline, type SparklinePoint } from '#lib/metrics/history.js';
import { getContainerMetrics } from './containers.js';
import { getNodeMetrics, getOverview } from './node.js';

/** Partie de l'événement SvelteKit dont les chargements ont besoin. */
type OverviewEvent = Pick<ServerLoadEvent, 'fetch' | 'depends'>;

/**
 * Vue d'ensemble du nœud, rechargée par `invalidate('app:proxmox')`.
 *
 * @returns Le résultat de l'appel et l'heure du chargement.
 */
export async function loadOverview({ fetch, depends }: OverviewEvent) {
	depends('app:proxmox');

	return {
		proxmox: await getOverview(fetch),
		fetchedAt: new Date().toISOString()
	};
}

/** Historique CPU de la dernière heure, pour les mini-graphiques. */
export interface CpuHistory {
	node: SparklinePoint[] | null;
	containers: Record<number, SparklinePoint[]>;
}

/**
 * Vue d'ensemble complétée par l'historique CPU du nœud et des conteneurs
 * démarrés. Un historique indisponible est simplement omis : la page
 * s'affiche quand même.
 */
export async function loadOverviewWithHistory(event: OverviewEvent) {
	const { fetch } = event;
	const [overview, node] = await Promise.all([loadOverview(event), getNodeMetrics(fetch, 'hour')]);

	const running = overview.proxmox.online
		? overview.proxmox.data.containers.filter((c) => c.running)
		: [];
	const containers = await Promise.all(
		running.map((c) => getContainerMetrics(fetch, c.id, 'hour'))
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
