export interface Env {
  PORT: number;
  PROXMOX_URL: string;
  PROXMOX_NODE: string;
  PROXMOX_TOKEN_ID: string;
  PROXMOX_TOKEN_SECRET: string;
  PROXMOX_INSECURE_TLS: boolean;
  // Conteneurs sur lesquels le dashboard refuse d'agir, à commencer par le sien
  PROTECTED_VMIDS: number[];
  // Compte unique du dashboard : `npm run auth:setup` produit le hash et le secret
  AUTH_USERNAME: string;
  AUTH_PASSWORD_HASH: string;
  AUTH_JWT_SECRET: string;
  // Durée de validité d'une connexion, ex. « 12h » ou « 7d »
  AUTH_SESSION_TTL: string;
}

const REQUIRED = [
  'PROXMOX_URL',
  'PROXMOX_NODE',
  'PROXMOX_TOKEN_ID',
  'PROXMOX_TOKEN_SECRET',
  'AUTH_USERNAME',
  'AUTH_PASSWORD_HASH',
  'AUTH_JWT_SECRET',
] as const;

// HS256 exige au moins 32 octets de secret
const MIN_JWT_SECRET_BYTES = 32;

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
    AUTH_USERNAME: String(raw.AUTH_USERNAME).trim(),
    AUTH_PASSWORD_HASH: parsePasswordHash(raw.AUTH_PASSWORD_HASH),
    AUTH_JWT_SECRET: parseJwtSecret(raw.AUTH_JWT_SECRET),
    AUTH_SESSION_TTL: parseTtl(raw.AUTH_SESSION_TTL),
  };
}

// Un mot de passe en clair à la place du hash ne doit pas passer inaperçu
function parsePasswordHash(raw: unknown): string {
  const hash = String(raw).trim();
  if (!hash.startsWith('$scrypt$')) {
    throw new Error(
      'AUTH_PASSWORD_HASH doit être un hash scrypt ($scrypt$…) : générez-le avec `npm run auth:setup`',
    );
  }
  return hash;
}

function parseJwtSecret(raw: unknown): string {
  const secret = String(raw);
  if (Buffer.byteLength(secret) < MIN_JWT_SECRET_BYTES) {
    throw new Error(
      `AUTH_JWT_SECRET doit faire au moins ${MIN_JWT_SECRET_BYTES} octets : générez-le avec \`npm run auth:setup\``,
    );
  }
  return secret;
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

// « 30m », « 12h », « 7d » : une durée sans unité serait lue en millisecondes
function parseTtl(raw: unknown): string {
  const ttl = typeof raw === 'string' && raw.trim() ? raw.trim() : '12h';
  if (!/^\d+[mhd]$/.test(ttl)) {
    throw new Error(
      `AUTH_SESSION_TTL doit être une durée comme 30m, 12h ou 7d (reçu : ${ttl})`,
    );
  }
  return ttl;
}
