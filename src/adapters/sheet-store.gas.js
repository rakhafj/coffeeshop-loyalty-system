/**
 * Storage adapter on top of SpreadsheetApp.
 *
 * This is the only file that touches the Google Sheets API. The domain core
 * only sees the contract: createSheet, readHeaders, appendRow, readRows,
 * deleteRows.
 */

/**
 * Resolve which spreadsheet to use, from two different contexts.
 *
 * When the script is bound to a spreadsheet and run from the editor, menu, or
 * a dialog, `getActiveSpreadsheet()` returns its container and SPREADSHEET_ID
 * is not needed.
 *
 * When it runs as a web app, `getActiveSpreadsheet()` returns null because
 * there is no active document — Apps Script states explicitly that these
 * methods are unavailable to web apps. That is why the fallback is required
 * (ADR-0011).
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
      'SPREADSHEET_ID is not set in Script Properties. Set it when the script is not ' +
        'bound to a spreadsheet, for example when used as a web app.'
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
     * Create a sheet only when it genuinely does not exist yet.
     *
     * Deliberately never rewrites the header of an existing sheet. A header
     * that differs is reported as drift rather than repaired: the shop owner
     * edits these sheets directly, and overwriting row 1 would orphan the data
     * below it without a trace (ADR-0012).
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

    /**
     * Cheap existence check: one getSheets call, no range reads.
     *
     * Used to validate the SCHEMA_READY marker without paying for a full
     * header read on every request.
     */
    hasAllSheets: function (names) {
      var present = {};
      spreadsheet.getSheets().forEach(function (sheet) {
        present[sheet.getName()] = true;
      });
      return names.every(function (name) {
        return present[name] === true;
      });
    },

    /**
     * Append a row by mapping keys onto the sheet's own header.
     *
     * Refuses when the sheet is drifted or empty. Mapping onto a missing
     * header would silently drop the columns that are not there — a Member
     * whose phone number never got stored simply registers again on every
     * login — so a broken sheet must fail loudly instead of corrupting data.
     */
    appendRow: function (name, row) {
      var sheet = sheetFor(name);
      if (!sheet) throw new Error('Unknown sheet: ' + name);

      var header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      if (!header.length) {
        throw new Error('Sheet ' + name + ' has no header; run "Periksa sheet"');
      }

      var unknown = Object.keys(row).filter(function (key) {
        return header.indexOf(key) === -1;
      });
      if (unknown.length) {
        throw new Error(
          'Sheet ' + name + ' is missing columns: ' + unknown.join(', ') + '; run "Periksa sheet"'
        );
      }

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
     * Update specific columns of one data row, addressed by its position in
     * readRows (0 = first data row, which is sheet row 2).
     *
     * Only the named columns are written, so unrelated edits by the shop owner
     * in other columns are left alone. Like appendRow, it refuses to write when
     * the sheet header is missing or lacks the columns being set.
     */
    updateRow: function (name, index, changes) {
      var sheet = sheetFor(name);
      if (!sheet) throw new Error('Unknown sheet: ' + name);

      var header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      if (!header.length) {
        throw new Error('Sheet ' + name + ' has no header; run "Periksa sheet"');
      }

      var keys = Object.keys(changes);
      var unknown = keys.filter(function (key) {
        return header.indexOf(key) === -1;
      });
      if (unknown.length) {
        throw new Error(
          'Sheet ' + name + ' is missing columns: ' + unknown.join(', ') + '; run "Periksa sheet"'
        );
      }

      var sheetRow = index + 2;
      if (sheetRow > sheet.getLastRow()) {
        throw new Error('Row ' + index + ' does not exist in ' + name);
      }

      keys.forEach(function (key) {
        var column = header.indexOf(key) + 1;
        var value = changes[key] === undefined ? '' : changes[key];
        sheet.getRange(sheetRow, column).setValues([[value]]);
      });
    },

    /**
     * Delete data rows by sheet row number (1 = header).
     *
     * Deletes from the bottom up so the row numbers above do not shift midway.
     * Deleting from the top would move the remaining rows after every delete
     * and invalidate the numbers already computed.
     *
     * A missing sheet is an error, not "nothing to delete": reporting zero
     * would make a missing sheet look like a successful cleanup.
     */
    deleteRows: function (name, rowNumbers) {
      var sheet = sheetFor(name);
      if (!sheet) throw new Error('Unknown sheet: ' + name);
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
