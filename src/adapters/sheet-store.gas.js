/**
 * Adaptor penyimpanan di atas SpreadsheetApp.
 *
 * Inilah satu-satunya berkas yang menyentuh API Google Sheets. Inti domain
 * hanya melihat kontrak: createSheet, readHeaders, appendRow, readRows,
 * deleteRows.
 */

/**
 * Menentukan spreadsheet yang dipakai, dari dua konteks berbeda.
 *
 * Saat skrip terikat pada spreadsheet dan dijalankan dari editor, menu, atau
 * dialog, `getActiveSpreadsheet()` mengembalikan spreadsheet induknya dan
 * SPREADSHEET_ID tidak diperlukan.
 *
 * Saat dijalankan sebagai web app, `getActiveSpreadsheet()` mengembalikan null
 * karena tidak ada dokumen aktif — Apps Script secara eksplisit menyatakan
 * method ini tidak tersedia untuk web app. Karena itu jalur cadangannya wajib.
 */
function resolveSpreadsheet() {
  var active = null;
  try {
    active = SpreadsheetApp.getActiveSpreadsheet();
  } catch (error) {
    active = null;
  }
  if (active) return active;

  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) {
    throw new Error(
      'SPREADSHEET_ID belum diisi di Script Properties. Isi saat skrip tidak terikat ' +
        'pada spreadsheet, misalnya ketika dipakai sebagai web app.'
    );
  }
  return SpreadsheetApp.openById(id);
}

export function createSheetStore() {
  var spreadsheet = resolveSpreadsheet();

  function sheetFor(name) {
    var sheet = spreadsheet.getSheetByName(name);
    if (!sheet) return null;
    return sheet;
  }

  return {
    /**
     * Membuat sheet hanya bila benar-benar belum ada.
     *
     * Sengaja tidak pernah menimpa header sheet yang sudah ada. Header yang
     * berbeda dilaporkan sebagai drift, bukan diperbaiki: pemilik kedai
     * mengedit sheet ini langsung, dan menimpa baris pertama akan membuat
     * data di bawahnya kehilangan kolomnya tanpa jejak.
     */
    createSheet: function (name, header) {
      if (sheetFor(name)) return false;
      var sheet = spreadsheet.insertSheet(name);
      sheet.getRange(1, 1, 1, header.length).setValues([header]);
      return true;
    },

    readHeaders: function () {
      var headers = {};
      spreadsheet.getSheets().forEach(function (sheet) {
        var name = sheet.getName();
        var lastRow = sheet.getLastRow();
        if (lastRow < 1) {
          headers[name] = [];
          return;
        }
        var lastColumn = sheet.getLastColumn();
        headers[name] = sheet.getRange(1, 1, 1, lastColumn).getValues()[0];
      });
      return headers;
    },

    appendRow: function (name, row) {
      var sheet = sheetFor(name);
      if (!sheet) throw new Error('Sheet tidak dikenal: ' + name);
      var header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      var values = header.map(function (column) {
        return row[column] === undefined ? '' : row[column];
      });
      sheet.appendRow(values);
    },

    readRows: function (name) {
      var sheet = sheetFor(name);
      if (!sheet) return [];
      var lastRow = sheet.getLastRow();
      if (lastRow < 2) return [];
      var lastColumn = sheet.getLastColumn();
      var header = sheet.getRange(1, 1, 1, lastColumn).getValues()[0];
      var values = sheet.getRange(2, 1, lastRow - 1, lastColumn).getValues();
      return values.map(function (rowValues) {
        var row = {};
        header.forEach(function (column, index) {
          row[column] = rowValues[index];
        });
        return row;
      });
    },

    /**
     * Menghapus baris data berdasarkan nomor baris sheet (1 = header).
     *
     * Dihapus dari bawah ke atas agar nomor baris di atasnya tidak bergeser
     * di tengah proses. Kalau menghapus dari atas, setiap penghapusan
     * menggeser sisa baris dan nomor yang sudah dihitung jadi salah.
     *
     * Sheet yang tidak ada dianggap kesalahan, bukan "tidak ada yang perlu
     * dihapus": melaporkan nol membuat sheet yang hilang tampak seperti
     * pembersihan yang berhasil.
     */
    deleteRows: function (name, rowNumbers) {
      var sheet = sheetFor(name);
      if (!sheet) throw new Error('Sheet tidak dikenal: ' + name);
      if (!rowNumbers.length) return 0;

      var sorted = rowNumbers.slice().sort(function (a, b) {
        return b - a;
      });

      sorted.forEach(function (rowNumber) {
        sheet.deleteRow(rowNumber);
      });

      return sorted.length;
    },
  };
}
