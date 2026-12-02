import { describe, expect, it } from 'vitest';

import { MAX_FAILURES, isLocked, recordFailure } from '../../src/domain/throttle.js';

describe('recordFailure', () => {
  it('counts failures without locking below the limit', () => {
    const state = recordFailure({ failures: 0, nowIso: '2026-01-01T10:00:00.000Z' });

    expect(state.failures).toBe(1);
    expect(state.locked).toBe(false);
    expect(state.lockedUntil).toBe('');
  });

  it('locks on the fifth consecutive failure', () => {
    const state = recordFailure({
      failures: MAX_FAILURES - 1,
      nowIso: '2026-01-01T10:00:00.000Z',
    });

    expect(state.locked).toBe(true);
    expect(state.lockedUntil).toBe('2026-01-01T10:15:00.000Z');
  });

  it('keeps locking on every further failure', () => {
    const state = recordFailure({ failures: 7, nowIso: '2026-01-01T10:00:00.000Z' });

    expect(state.locked).toBe(true);
  });
});

describe('isLocked', () => {
  const until = '2026-01-01T10:15:00.000Z';

  it('is locked before the timestamp', () => {
    expect(isLocked({ lockedUntil: until, nowIso: '2026-01-01T10:14:59.000Z' })).toBe(true);
  });

  it('is unlocked at the exact timestamp', () => {
    expect(isLocked({ lockedUntil: until, nowIso: until })).toBe(false);
  });

  it('is unlocked after the timestamp', () => {
    expect(isLocked({ lockedUntil: until, nowIso: '2026-01-01T10:16:00.000Z' })).toBe(false);
  });

  it('treats an empty or unreadable lock as unlocked', () => {
    expect(isLocked({ lockedUntil: '', nowIso: until })).toBe(false);
    expect(isLocked({ lockedUntil: 'bukan tanggal', nowIso: until })).toBe(false);
    expect(isLocked({ lockedUntil: undefined, nowIso: until })).toBe(false);
  });
});
