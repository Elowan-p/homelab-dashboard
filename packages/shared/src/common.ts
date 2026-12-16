// Résultat d'un service externe : les données s'il répond, sinon le message d'erreur
export type ServiceStatusDto<T> =
  | { online: true; data: T }
  | { online: false; error: string };
