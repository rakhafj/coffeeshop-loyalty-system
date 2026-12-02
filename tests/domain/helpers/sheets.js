/**
 * Minimal store that answers for a single sheet.
 *
 * Used by services that read only one sheet, so the test does not have to set
 * up all five. Returns copies, like the real adapter.
 */
export function sheetOf(name, rows) {
  return {
    readRows(requested) {
      if (requested !== name) throw new Error(`Unexpected sheet: ${requested}`);
      return rows.map((row) => ({ ...row }));
    },
  };
}
