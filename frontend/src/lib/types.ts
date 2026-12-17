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
	DiskHealth,
	DiskKind,
	DiskRowDto,
	LoginResponseDto,
	MetricPointDto,
	MetricsTimeframe,
	MountPointDto,
	NetworkInterfaceDto,
	NodeHeaderDto,
	NodeOverviewDto,
	PhysicalDiskDto,
	ServiceStatusDto,
	SparklinePointDto,
	StorageAlertDto,
	StorageDetailDto,
	StorageSummaryDto,
	TaskStatusDto,
	UpdateDashboardPrefsDto,
	UsageBytesDto
} from '@homelab/shared';

// Règles partagées, exécutées aussi côté navigateur
export {
	allowedActions,
	CONTAINER_ACTIONS,
	isContainerAction,
	isMetricsTimeframe,
	METRICS_TIMEFRAMES
} from '@homelab/shared';
