/**
 * Configuration du backend, lue dans `.env` puis validée par {@link validateEnv}.
 * `backend/.env.example` décrit chaque variable.
 */
export interface Env {
  /** Port HTTP du backend (3000 par défaut). */
  PORT: number;
  /** URL de l'API Proxmox, sans `/` final : `https://192.168.1.10:8006`. */
  PROXMOX_URL: string;
  /** Nom du nœud Proxmox à surveiller. */
  PROXMOX_NODE: string;
  /** Identifiant du jeton d'API Proxmox : `utilisateur@realm!nom`. */
  PROXMOX_TOKEN_ID: string;
  PROXMOX_TOKEN_SECRET: string;
  /** `true` pour accepter le certificat auto-signé de Proxmox. */
  PROXMOX_INSECURE_TLS: boolean;
  /** Conteneurs sur lesquels le dashboard refuse toute action ou modification. */
  PROTECTED_VMIDS: number[];
  AUTH_USERNAME: string;
  /** Hash scrypt du mot de passe (`$scrypt$…`), produit par `npm run auth:setup`. */
  AUTH_PASSWORD_HASH: string;
  /** Clé de signature des JWT, d'au moins 32 octets. */
  AUTH_JWT_SECRET: string;
  /** Durée d'une session : `30m`, `12h`, `7d`… (12h par défaut). */
  AUTH_SESSION_TTL: string;
  /**
   * Remontage des disques par SSH sur l'hôte : `utilisateur@hôte`, ou
   * `ssh://utilisateur@hôte:port`. `null` désactive le bouton « Remonter ».
   */
  REMOUNT_SSH_TARGET: string | null;
  /** Chemin de la clé privée SSH dédiée au remontage, obligatoire avec la cible. */
  REMOUNT_SSH_KEY: string | null;
}

/** Variables sans valeur par défaut : leur absence empêche le démarrage. */
const REQUIRED = [
  'PROXMOX_URL',
  'PROXMOX_NODE',
  'PROXMOX_TOKEN_ID',
  'PROXMOX_TOKEN_SECRET',
  'AUTH_USERNAME',
  'AUTH_PASSWORD_HASH',
  'AUTH_JWT_SECRET',
] as const;

const MIN_JWT_SECRET_BYTES = 32;

/**
 * Valide et convertit les variables d'environnement au démarrage, pour que
 * le reste du code lise une configuration typée et déjà vérifiée.
 *
 * @param raw - Variables brutes, telles que les fournit `@nestjs/config`.
 * @returns La configuration typée.
 * @throws `Error` si une variable manque ou a un format invalide : le message
 * indique laquelle et comment la corriger.
 */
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
    ...parseRemount(raw.REMOUNT_SSH_TARGET, raw.REMOUNT_SSH_KEY),
  };
}

/** Texte nettoyé, `null` s'il est absent ou vide. */
const optionalText = (raw: unknown) =>
  typeof raw === 'string' && raw.trim() ? raw.trim() : null;

/**
 * La cible et la clé vont ensemble. La cible est passée telle quelle à `ssh` :
 * elle ne doit ni commencer par `-` (option) ni contenir d'espace.
 */
function parseRemount(
  rawTarget: unknown,
  rawKey: unknown,
): Pick<Env, 'REMOUNT_SSH_TARGET' | 'REMOUNT_SSH_KEY'> {
  const target = optionalText(rawTarget);
  const key = optionalText(rawKey);
  if (target === null) {
    return { REMOUNT_SSH_TARGET: null, REMOUNT_SSH_KEY: null };
  }
  if (target.startsWith('-') || /\s/.test(target) || !target.includes('@')) {
    throw new Error(
      `REMOUNT_SSH_TARGET doit être de la forme utilisateur@hôte (reçu : ${target})`,
    );
  }
  if (key === null) {
    throw new Error(
      'REMOUNT_SSH_KEY doit donner le chemin de la clé privée quand REMOUNT_SSH_TARGET est défini',
    );
  }
  return { REMOUNT_SSH_TARGET: target, REMOUNT_SSH_KEY: key };
}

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

function parseTtl(raw: unknown): string {
  const ttl = typeof raw === 'string' && raw.trim() ? raw.trim() : '12h';
  if (!/^\d+[mhd]$/.test(ttl)) {
    throw new Error(
      `AUTH_SESSION_TTL doit être une durée comme 30m, 12h ou 7d (reçu : ${ttl})`,
    );
  }
  return ttl;
}
