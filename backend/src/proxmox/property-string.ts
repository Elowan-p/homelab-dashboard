/**
 * Lecture des formats texte propres à Proxmox, utilisés dans la configuration
 * des conteneurs et des stockages.
 *
 * @packageDocumentation
 */

/**
 * Découpe une « property string » Proxmox en dictionnaire.
 *
 * @param raw - Chaîne brute, par exemple `local-lvm:vm-105-disk-0,size=8G`.
 * @param defaultKey - Clé donnée à une valeur sans `=` (ici `volume`).
 * @returns `{ volume: 'local-lvm:vm-105-disk-0', size: '8G' }`.
 */
export function parsePropertyString(
  raw: string,
  defaultKey?: string,
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const part of raw.split(',')) {
    if (part === '') continue;
    const eq = part.indexOf('=');
    if (eq === -1) {
      if (defaultKey) result[defaultKey] = part;
    } else {
      result[part.slice(0, eq)] = part.slice(eq + 1);
    }
  }
  return result;
}

/** Suffixes de taille Proxmox, en puissances de 1024. */
const SIZE_UNITS = ['', 'K', 'M', 'G', 'T'];

/**
 * Convertit une taille Proxmox (`8G`, `512M`, `1.5T`) en octets.
 *
 * @returns La taille en octets, ou `null` si le format est inconnu.
 */
export function parseSize(raw: string): number | null {
  const match = /^(\d+(?:\.\d+)?)([KMGT])?$/i.exec(raw.trim());
  if (!match) return null;
  const exp = SIZE_UNITS.indexOf((match[2] ?? '').toUpperCase());
  return Math.round(Number(match[1]) * 1024 ** exp);
}

/** Découpe une liste séparée par des virgules en ignorant les entrées vides. */
export const splitList = (raw: string | undefined): string[] =>
  (raw ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

/** Convertit une fraction (0,423) en pourcentage arrondi au dixième (42,3). */
export const toPercent = (fraction = 0): number =>
  Math.round(fraction * 1000) / 10;
