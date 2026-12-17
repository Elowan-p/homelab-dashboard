import { describe, expect, it } from 'vitest';
import { allowedActions, CONTAINER_ACTIONS, isContainerAction } from './containers.ts';

describe('allowedActions', () => {
  it('ne propose que le démarrage pour un conteneur arrêté', () => {
    expect(allowedActions(false)).toEqual(['start']);
  });

  it('propose l’extinction, l’arrêt et le redémarrage pour un conteneur en marche', () => {
    expect(allowedActions(true)).toEqual(['shutdown', 'stop', 'reboot']);
  });

  it('couvre chaque action une seule fois entre les deux états', () => {
    const all = [...allowedActions(false), ...allowedActions(true)];
    expect([...all].sort()).toEqual([...CONTAINER_ACTIONS].sort());
  });
});

describe('isContainerAction', () => {
  it('reconnaît les actions connues et rien d’autre', () => {
    expect(isContainerAction('reboot')).toBe(true);
    expect(isContainerAction('destroy')).toBe(false);
    expect(isContainerAction(undefined)).toBe(false);
  });
});
