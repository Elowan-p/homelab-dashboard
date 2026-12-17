// Types partagés avec le backend (package @homelab/shared)
export type {
	ContainerAction,
	ContainerActionResultDto,
	ContainerBadgeDto,
	ContainerConfigDto,
	ContainerDetailDto,
	ContainerHeaderDto,
	ContainerSummaryDto,
	DashboardPrefsDto,
	MountPointDto,
	NetworkInterfaceDto,
	NodeHeaderDto,
	NodeOverviewDto,
	ServiceStatusDto,
	StorageSummaryDto,
	TaskStatusDto,
	UpdateDashboardPrefsDto,
	UsageBytesDto
} from '@homelab/shared';

// Règles partagées, exécutées aussi côté navigateur
export { allowedActions, CONTAINER_ACTIONS, isContainerAction } from '@homelab/shared';
