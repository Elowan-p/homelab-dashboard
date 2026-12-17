import { BadRequestException, ParseEnumPipe } from '@nestjs/common';

/**
 * Crée un pipe qui n'accepte qu'une des valeurs d'une liste `as const`, et
 * répond 400 avec la liste des valeurs admises sinon.
 *
 * @typeParam T - Tuple des valeurs admises.
 * @param values - Valeurs admises, par exemple `CONTAINER_ACTIONS`.
 * @param label - Nom du paramètre dans le message d'erreur (« Action »…).
 */
export function oneOfPipe<T extends readonly string[]>(
  values: T,
  label: string,
) {
  const asEnum = Object.fromEntries(values.map((value) => [value, value]));
  return new ParseEnumPipe(asEnum, {
    exceptionFactory: () =>
      new BadRequestException(
        `${label} inconnue : attendu ${values.join(', ')}`,
      ),
  });
}
