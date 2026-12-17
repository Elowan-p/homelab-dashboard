/**
 * Type guards génériques, partagés par le backend et le frontend pour
 * restreindre une valeur `unknown` (corps JSON, paramètre d'URL…) sans `as`.
 *
 * @packageDocumentation
 */

/**
 * Vérifie qu'une valeur est un objet non nul (et pas un tableau), dont on peut
 * ensuite lire les propriétés une à une.
 *
 * @param value - Valeur de provenance inconnue, par exemple un corps JSON.
 * @returns `true` si `value` est un objet simple.
 *
 * @example
 * ```ts
 * const body: unknown = await res.json();
 * if (isRecord(body) && typeof body.message === 'string') console.log(body.message);
 * ```
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Vérifie qu'une valeur fait partie d'une liste de littéraux déclarée `as const`,
 * et restreint son type à l'union de ces littéraux.
 *
 * @typeParam T - Tuple en lecture seule des valeurs admises.
 * @param values - Valeurs admises, par exemple `CONTAINER_ACTIONS`.
 * @param value - Valeur à tester.
 * @returns `true` si `value` est l'une des `values`.
 *
 * @example
 * ```ts
 * const COLORS = ['red', 'green'] as const;
 * if (isOneOf(COLORS, input)) input; // 'red' | 'green'
 * ```
 */
export function isOneOf<T extends readonly unknown[]>(
  values: T,
  value: unknown,
): value is T[number] {
  return values.includes(value);
}
