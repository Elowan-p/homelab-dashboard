import { describe, expect, it } from 'vitest';
import { isTaskStatusDto } from './tasks.ts';

describe('isTaskStatusDto', () => {
  it('accepte une tâche en cours, réussie ou en échec', () => {
    expect(isTaskStatusDto({ taskId: 'UPID:pve:1', state: 'running', error: null })).toBe(true);
    expect(isTaskStatusDto({ taskId: 'UPID:pve:1', state: 'error', error: 'CT is locked' })).toBe(
      true,
    );
  });

  it('refuse un corps qui n’a pas la forme attendue', () => {
    expect(isTaskStatusDto(null)).toBe(false);
    expect(isTaskStatusDto({ taskId: 'UPID:pve:1', state: 'done', error: null })).toBe(false);
    expect(isTaskStatusDto({ taskId: 42, state: 'ok', error: null })).toBe(false);
    expect(isTaskStatusDto({ taskId: 'UPID:pve:1', state: 'ok' })).toBe(false);
  });
});
