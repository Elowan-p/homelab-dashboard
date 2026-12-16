export interface DashboardPrefsDto {
  refreshIntervalSeconds: number;
  hiddenCards: string[];
  theme: 'light' | 'dark';
}

export type UpdateDashboardPrefsDto = Partial<DashboardPrefsDto>;
