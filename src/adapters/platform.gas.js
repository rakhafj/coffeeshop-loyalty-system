/**
 * Adaptor platform: jam, id, dan kunci.
 *
 * Kunci dipakai di sekitar setiap operasi tulis. Apps Script tidak punya
 * transaksi, jadi tanpa kunci dua penulisan bersamaan dapat saling menimpa.
 */
export function createPlatform(lockTimeoutMs) {
  var timeout = lockTimeoutMs || 10000;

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
