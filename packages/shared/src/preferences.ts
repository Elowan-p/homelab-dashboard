export interface DashboardPrefsDto {
  refreshIntervalSeconds: number;
  hiddenCards: string[];
  theme: 'light' | 'dark';
}

// Mise à jour partielle : on n'envoie que les champs modifiés
export type UpdateDashboardPrefsDto = Partial<DashboardPrefsDto>;
