/**
 * Platform adapter: clock, ids, and locking.
 *
 * The lock wraps every write. Apps Script has no transactions, so without it
 * two concurrent writes can overwrite each other.
 */
export function createPlatform() {
  var timeout = 10000;

  return {
    clock: {
      now: function () {
        return new Date().toISOString();
      },
    },
    newId: function () {
      return Utilities.getUuid();
    },
    withLock: function (fn) {
      var lock = LockService.getScriptLock();
      if (!lock.tryLock(timeout)) {
        throw new Error('LOCK_TIMEOUT');
      }
      try {
        return fn();
      } finally {
        lock.releaseLock();
      }
    },
  };
}
