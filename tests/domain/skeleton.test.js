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
    store.createSheet(name, SHEETS[name]);
  }
  return store;
}

describe('skeleton service', () => {
  it('reports the sheets as ready once every sheet has the expected header', () => {
    const result = buildService(provisioned()).getSkeleton();

    expect(result.sheetsReady).toBe(true);
    expect(result.missingSheets).toEqual([]);
    expect(result.driftedSheets).toEqual([]);
    expect(result.sheets).toEqual(SHEET_NAMES);
    expect(result.cycle).toBe('TATIDO');
  });

  it('reports which sheets are missing on a blank spreadsheet', () => {
    const result = buildService(createMemoryStore()).getSkeleton();

    expect(result.sheetsReady).toBe(false);
    expect(result.missingSheets).toEqual(SHEET_NAMES);
    expect(result.driftedSheets).toEqual([]);
  });

  it('reports a drifted header as drifted, not as missing', () => {
    const store = createMemoryStore();
    store.createSheet('Members', ['member_id', 'nomor_hp', 'catatan']);

    const result = buildService(store).getSkeleton();

    expect(result.driftedSheets).toEqual(['Members']);
    expect(result.missingSheets).toContain('Purchases');
    expect(result.missingSheets).not.toContain('Members');
    expect(result.sheetsReady).toBe(false);
  });

  it('does not treat a drifted sheet as ready even when all others are fine', () => {
    const store = provisioned();
    store.createSheet('Extra', ['x']);
    // Simulate drift by building the store with a wrong Members header.
    const drifted = createMemoryStore();
    for (const name of SHEET_NAMES) {
      drifted.createSheet(name, name === 'Members' ? ['member_id'] : SHEETS[name]);
    }

    const result = buildService(drifted).getSkeleton();

    expect(result.driftedSheets).toEqual(['Members']);
    expect(result.missingSheets).toEqual([]);
    expect(result.sheetsReady).toBe(false);
  });

  it('reports a sheet that exists but has an empty header as drifted, not missing', () => {
    const store = createMemoryStore();
    store.createSheet('Members', []);

    const result = buildService(store).getSkeleton();

    expect(result.driftedSheets).toEqual(['Members']);
    expect(result.missingSheets).not.toContain('Members');
    expect(result.sheetsReady).toBe(false);
  });

  it('stamps the response with the injected clock and id', () => {
    const result = buildService(provisioned()).getSkeleton();

    expect(result.checkedAt).toBe('2026-01-01T00:00:00.000Z');
    expect(result.requestId).toBe('id-1');
  });
});

describe('memory store', () => {
  it('refuses to recreate an existing sheet', () => {
    const store = provisioned();

    expect(store.createSheet('Members', SHEETS.Members)).toBe(false);
  });

  it('never rewrites the header of an existing sheet', () => {
    const store = createMemoryStore();
    store.createSheet('Members', ['member_id', 'catatan']);

    store.createSheet('Members', SHEETS.Members);

    expect(store.inspectHeader('Members')).toEqual(['member_id', 'catatan']);
  });
});
