export interface Env {
  PORT: number;
  PROXMOX_URL: string;
  PROXMOX_NODE: string;
  PROXMOX_TOKEN_ID: string;
  PROXMOX_TOKEN_SECRET: string;
  PROXMOX_INSECURE_TLS: boolean;
  // Conteneurs sur lesquels le dashboard refuse d'agir, à commencer par le sien
  PROTECTED_VMIDS: number[];
}

const REQUIRED = [
  'PROXMOX_URL',
  'PROXMOX_NODE',
  'PROXMOX_TOKEN_ID',
  'PROXMOX_TOKEN_SECRET',
] as const;

export function validateEnv(raw: Record<string, unknown>): Env {
  const missing = REQUIRED.filter((key) => !raw[key]);
  if (missing.length > 0) {
    throw new Error(
      `Variable d'environnement manquante : ${missing.join(', ')}`,
    );
  }
  return {
    PORT: Number(raw.PORT ?? 3000),
    PROXMOX_URL: String(raw.PROXMOX_URL).replace(/\/$/, ''),
    PROXMOX_NODE: String(raw.PROXMOX_NODE),
    PROXMOX_TOKEN_ID: String(raw.PROXMOX_TOKEN_ID),
    PROXMOX_TOKEN_SECRET: String(raw.PROXMOX_TOKEN_SECRET),
    PROXMOX_INSECURE_TLS: raw.PROXMOX_INSECURE_TLS === 'true',
    PROTECTED_VMIDS: parseVmids(raw.PROTECTED_VMIDS),
  };
}

// « 100, 101 » → [100, 101]. Une valeur invalide bloque le démarrage : une faute de frappe ne doit pas désactiver la protection.
function parseVmids(raw: unknown): number[] {
  const parts = (typeof raw === 'string' ? raw : '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  const invalid = parts.filter((part) => !/^\d+$/.test(part));
  if (invalid.length > 0) {
    throw new Error(
      `PROTECTED_VMIDS doit lister des identifiants séparés par des virgules (invalide : ${invalid.join(', ')})`,
    );
  }
  return parts.map(Number);
}
