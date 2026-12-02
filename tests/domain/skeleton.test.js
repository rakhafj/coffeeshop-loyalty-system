import { describe, expect, it } from 'vitest';

import { createSkeletonService } from '../../src/domain/skeleton.js';
import { SHEETS, SHEET_NAMES } from '../../src/domain/schema.js';
import { createMemoryStore } from '../fakes/memory-store.js';

function buildService(store) {
  let counter = 0;
  return createSkeletonService({
    store,
    clock: { now: () => '2026-01-01T00:00:00.000Z' },
    newId: () => {
      counter += 1;
      return `id-${counter}`;
    },
  });
}

function provisioned() {
  const store = createMemoryStore();
  for (const name of SHEET_NAMES) {
    store.ensureSheet(name, SHEETS[name]);
  }
  return store;
}

describe('skeleton service', () => {
  it('reports the sheets as ready once every sheet has the expected header', () => {
    const result = buildService(provisioned()).getSkeleton();

    expect(result.sheetsReady).toBe(true);
    expect(result.missingSheets).toEqual([]);
    expect(result.sheets).toEqual(SHEET_NAMES);
    expect(result.cycle).toBe('TATIDO');
  });

  it('reports which sheets are missing on a blank spreadsheet', () => {
    const result = buildService(createMemoryStore()).getSkeleton();

    expect(result.sheetsReady).toBe(false);
    expect(result.missingSheets).toEqual(SHEET_NAMES);
  });

  it('reports a sheet as missing when its header has drifted', () => {
    const store = provisioned();
    store.ensureSheet('Members', ['member_id', 'nomor_hp']);

    const result = buildService(store).getSkeleton();

    expect(result.sheetsReady).toBe(false);
    expect(result.missingSheets).toEqual(['Members']);
  });

  it('stamps the response with the injected clock and id', () => {
    const result = buildService(provisioned()).getSkeleton();

    expect(result.checkedAt).toBe('2026-01-01T00:00:00.000Z');
    expect(result.requestId).toBe('id-1');
  });
});
