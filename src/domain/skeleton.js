import { describeSkeleton, missingSheets } from '../domain/schema.js';

export function createSkeletonService({ store, clock, newId }) {
  return {
    getSkeleton() {
      const missing = missingSheets(store.readHeaders());
      return {
        ...describeSkeleton(),
        sheetsReady: Object.keys(missing).length === 0,
        missingSheets: Object.keys(missing),
        checkedAt: clock.now(),
        requestId: newId(),
      };
    },
  };
}
