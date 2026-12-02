import { describe, expect, it, vi } from 'vitest';

vi.stubGlobal('ContentService', {
  MimeType: { JSON: 'application/json' },
  createTextOutput: (text) => ({
    text,
    setMimeType() {
      return this;
    },
  }),
});

const { handleRequest } = await import('../../src/api/handler.gas.js');

function deps() {
  return {
    skeletonService: {
      getSkeleton: () => ({
        app: 'tatido-loyalty',
        cycle: 'TATIDO',
        sheets: [],
        sheetsReady: true,
        missingSheets: [],
        checkedAt: '2026-01-01T00:00:00.000Z',
        requestId: 'id-1',
      }),
    },
  };
}

function body(response) {
  return JSON.parse(response.text);
}

describe('handleRequest', () => {
  it('answers the skeleton action with ok and data', () => {
    const result = body(handleRequest({ action: 'skeleton' }, deps(), undefined));

    expect(result.ok).toBe(true);
    expect(result.data.cycle).toBe('TATIDO');
  });

  it('falls back to the default action when none is given', () => {
    const result = body(handleRequest({}, deps(), 'skeleton'));

    expect(result.ok).toBe(true);
    expect(result.data.app).toBe('tatido-loyalty');
  });

  it('rejects a request with no action and no default', () => {
    const result = body(handleRequest({}, deps(), undefined));

    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('MISSING_ACTION');
  });

  it('rejects an unknown action with a stable code', () => {
    const result = body(handleRequest({ action: 'tidak-ada' }, deps(), undefined));

    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('UNKNOWN_ACTION');
  });

  it('turns an internal failure into a stable error response', () => {
    const broken = {
      skeletonService: {
        getSkeleton() {
          throw new Error('meledak');
        },
      },
    };

    const result = body(handleRequest({ action: 'skeleton' }, broken, undefined));

    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('INTERNAL_ERROR');
    expect(result.error.message).toContain('meledak');
  });
});
