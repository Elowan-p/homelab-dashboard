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
	EditableContainerConfigDto,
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
	UpdateContainerConfigDto,
	UpdateDashboardPrefsDto,
	UsageBytesDto
} from '@homelab/shared';

// Règles partagées, exécutées aussi côté navigateur
export {
	allowedActions,
	CONTAINER_ACTIONS,
	CONTAINER_CONFIG_LIMITS,
	isContainerAction,
	isMetricsTimeframe,
	METRICS_TIMEFRAMES
} from '@homelab/shared';
