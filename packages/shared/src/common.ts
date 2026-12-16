export type ServiceStatusDto<T> =
  | { online: true; data: T }
  | { online: false; error: string };
