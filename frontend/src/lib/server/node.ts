import type { MetricPointDto, MetricsTimeframe, NodeOverviewDto } from '@homelab/shared';
import { callBackend, type BackendResult, type Fetch } from './backend.js';

/** `GET /api/proxmox/overview` : état du nœud, de ses conteneurs et de ses stockages. */
export function getOverview(fetch: Fetch): Promise<BackendResult<NodeOverviewDto>> {
	return callBackend(fetch, '/api/proxmox/overview');
}

/** `GET /api/proxmox/node/metrics` : historique du nœud sur une période. */
export function getNodeMetrics(
	fetch: Fetch,
	timeframe: MetricsTimeframe
): Promise<BackendResult<MetricPointDto[]>> {
	return callBackend(fetch, `/api/proxmox/node/metrics?timeframe=${timeframe}`);
}
