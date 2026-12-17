import { describe, expect, it } from 'vitest';
import { isOneOf, isRecord } from './guards.ts';

describe('isRecord', () => {
  it('accepte un objet simple', () => {
    expect(isRecord({ message: 'ok' })).toBe(true);
    expect(isRecord({})).toBe(true);
  });

  it('refuse null, les tableaux et les valeurs primitives', () => {
    expect(isRecord(null)).toBe(false);
    expect(isRecord([1, 2])).toBe(false);
    expect(isRecord('texte')).toBe(false);
    expect(isRecord(undefined)).toBe(false);
  });
});

describe('isOneOf', () => {
  const COLORS = ['red', 'green'] as const;

  it('reconnaît les valeurs de la liste et rien d’autre', () => {
    expect(isOneOf(COLORS, 'red')).toBe(true);
    expect(isOneOf(COLORS, 'blue')).toBe(false);
    expect(isOneOf(COLORS, 1)).toBe(false);
  });
});
