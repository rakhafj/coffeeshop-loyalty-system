/**
 * Adaptor penyimpanan di atas SpreadsheetApp.
 *
 * Inilah satu-satunya berkas yang menyentuh API Google Sheets. Inti domain
 * hanya melihat kontrak: ensureSheet, readHeaders, appendRow, readRows.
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
    ensureSheet: function (name, header) {
      var sheet = sheetFor(name);
      if (!sheet) {
        sheet = spreadsheet.insertSheet(name);
      }
      var current = sheet.getRange(1, 1, 1, header.length).getValues()[0];
      var matches =
        current.length === header.length &&
        header.every(function (column, index) {
          return current[index] === column;
        });
      if (!matches) {
        sheet.getRange(1, 1, 1, header.length).setValues([header]);
      }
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
  };
}
