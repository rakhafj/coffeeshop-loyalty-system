import { checkSchema, describeSkeleton } from '../domain/schema.js';

export function createSkeletonService({ store, clock, newId }) {
  return {
    getSkeleton() {
      const { missing, drifted } = checkSchema(store.readHeaders());
      const missingNames = Object.keys(missing);
      const driftedNames = Object.keys(drifted);

      return {
        ...describeSkeleton(),
        sheetsReady: missingNames.length === 0 && driftedNames.length === 0,
        missingSheets: missingNames,
        driftedSheets: driftedNames,
        checkedAt: clock.now(),
        requestId: newId(),
      };
    },
  };
}
