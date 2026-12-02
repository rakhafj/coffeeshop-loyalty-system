export function createMemoryStore() {
  const sheets = new Map();

  return {
    ensureSheet(name, header) {
      if (!sheets.has(name)) {
        sheets.set(name, { header: [...header], rows: [] });
      } else {
        sheets.get(name).header = [...header];
      }
    },

    readHeaders() {
      const headers = {};
      for (const [name, sheet] of sheets) {
        headers[name] = [...sheet.header];
      }
      return headers;
    },

    appendRow(name, row) {
      const sheet = sheets.get(name);
      if (!sheet) throw new Error(`Sheet tidak dikenal: ${name}`);
      sheet.rows.push({ ...row });
    },

    readRows(name) {
      const sheet = sheets.get(name);
      if (!sheet) return [];
      return sheet.rows.map((row) => ({ ...row }));
    },
  };
}
