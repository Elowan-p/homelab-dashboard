/** Occupation d'une ressource (mémoire, disque, swap), en octets. */
export interface UsageBytesDto {
  usedBytes: number;
  totalBytes: number;
}

/**
 * Un service distant a répondu.
 *
 * @typeParam T - Type de la donnée renvoyée.
 */
export interface ServiceOnlineDto<T> {
  online: true;
  data: T;
}

/** Un service distant n'a pas pu répondre. */
export interface ServiceOfflineDto {
  online: false;
  /** Message lisible par l'utilisateur. */
  error: string;
}

/**
 * Résultat d'un appel à un service distant. L'union est discriminée par
 * `online` : tester `result.online` donne accès à `data` ou à `error`.
 *
 * @typeParam T - Type de la donnée renvoyée en cas de succès.
 */
export type ServiceStatusDto<T> = ServiceOnlineDto<T> | ServiceOfflineDto;
