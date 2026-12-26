/**
 * Sri Ganesh Electricals - one-click dropdown lists for your Google Sheet.
 *
 * HOW TO USE (once):
 *  1. Open your Google Sheet ("Web_Item").
 *  2. Menu: Extensions > Apps Script. Delete any code shown.
 *  3. Paste ALL of this file, click the Save (disk) icon.
 *  4. At the top choose the function  applyPumpDropdowns  and press Run.
 *  5. Google asks permission the first time: Review permissions > choose your account >
 *     Advanced > Go to project (unsafe) > Allow. (It only edits YOUR sheet.)
 *  6. Go back to the Sheet: the cells in "Domestic Pumps" now have dropdown arrows.
 *
 * Run it again any time you add a new column or if the dropdowns disappear.
 */
function applyPumpDropdowns() {
  var SIZES = ['1 inch', '1.25 inch', '1.5 inch', '2 inch', '2.5 inch', '3 inch'];
  var RULES = {
    'delivery_size': SIZES,
    'delivery_pipe_size': SIZES,
    'suction_size': SIZES,
    'suction_pipe_size': SIZES,
    'body_type': ['SS', 'CI'],
    'phase': ['1', '3'],
    'type': ['Submersible', 'Monoblock']
  };
  var sheet = SpreadsheetApp.getActive().getSheetByName('Domestic Pumps');
  if (!sheet) { SpreadsheetApp.getUi().alert('Tab "Domestic Pumps" was not found.'); return; }
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
    .map(function (h) { return String(h).trim().toLowerCase().replace(/\s+/g, '_'); });
  var done = [];
  Object.keys(RULES).forEach(function (name) {
    var col = headers.indexOf(name);
    if (col < 0) return;
    var rule = SpreadsheetApp.newDataValidation()
      .requireValueInList(RULES[name], true)   // true = show the dropdown arrow
      .setAllowInvalid(false)                  // reject anything not in the list
      .build();
    sheet.getRange(2, col + 1, 1999, 1).setDataValidation(rule);
    done.push(name);
  });
  SpreadsheetApp.getUi().alert('Dropdowns added to: ' + (done.join(', ') || 'no matching columns found'));
}
