export function createMemoryStore() {
  const sheets = new Map();

  return {
    createSheet(name, header) {
      if (sheets.has(name)) return false;
      sheets.set(name, { header: [...header], rows: [] });
      return true;
    },

    readHeaders() {
      const headers = {};
      for (const [name, sheet] of sheets) {
        headers[name] = [...sheet.header];
      }
      return headers;
    },

    hasAllSheets(names) {
      return names.every((name) => sheets.has(name));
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

    updateRow(name, index, changes) {
      const sheet = sheets.get(name);
      if (!sheet) throw new Error(`Sheet tidak dikenal: ${name}`);
      if (index < 0 || index >= sheet.rows.length) {
        throw new Error(`Baris tidak ada: ${name}[${index}]`);
      }
      Object.assign(sheet.rows[index], changes);
    },

    deleteRows(name, rowNumbers) {
      const sheet = sheets.get(name);
      if (!sheet) return 0;

      const zeroBased = rowNumbers
        .slice()
        .sort((a, b) => b - a)
        .map((rowNumber) => rowNumber - 2);

      for (const index of zeroBased) {
        if (index < 0 || index >= sheet.rows.length) {
          throw new Error(`Nomor baris di luar jangkauan: ${index + 2}`);
        }
        sheet.rows.splice(index, 1);
      }

      return zeroBased.length;
    },

    /** Hanya untuk tes: membaca header yang tersimpan apa adanya. */
    inspectHeader(name) {
      const sheet = sheets.get(name);
      return sheet ? [...sheet.header] : undefined;
    },

    /**
     * Hanya untuk tes: mengubah baris data secara langsung.
     *
     * Dipakai untuk menyiapkan keadaan yang belum punya aksi sendiri, seperti
     * akun yang sudah dihapus. readRows mengembalikan salinan, jadi mutasi
     * pada hasilnya tidak berpengaruh.
     */
    patchRow(name, index, changes) {
      const sheet = sheets.get(name);
      if (!sheet || !sheet.rows[index]) throw new Error(`Baris tidak ada: ${name}[${index}]`);
      Object.assign(sheet.rows[index], changes);
    },
  };
}
