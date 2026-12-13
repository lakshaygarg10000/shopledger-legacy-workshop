// Date utilities for ShopLedger (Indian DD/MM/YYYY format)

function pad2(n) {
  return ('0' + n).slice(-2);
}

exports.today = function () {
  var d = new Date();
  return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear();
};

// Accepts DD/MM/YYYY database dates or YYYY-MM-DD date-picker values and
// normalizes both to an ISO key that sorts chronologically as text.
exports.normalizeDateKey = function (str) {
  if (!str) return '';
  var s = String(str).trim();
  var parts;
  if (s.indexOf('-') !== -1) {
    parts = s.split('-');
    if (parts.length === 3) {
      return parts[0] + '-' + pad2(parseInt(parts[1], 10)) + '-' + pad2(parseInt(parts[2], 10));
    }
  } else if (s.indexOf('/') !== -1) {
    parts = s.split('/');
    if (parts.length === 3) {
      return parts[2] + '-' + pad2(parseInt(parts[1], 10)) + '-' + pad2(parseInt(parts[0], 10));
    }
  }
  return s;
};

exports.getFiscalYear = function (dateStr) {
  var s = exports.normalizeDateKey(dateStr);
  var parts = s.split('-');
  if (parts.length !== 3) return 'FY21-22';
  var year = parseInt(parts[0], 10);
  var month = parseInt(parts[1], 10);
  if (month >= 4) {
    return 'FY' + String(year).slice(-2) + '-' + String(year + 1).slice(-2);
  }
  return 'FY' + String(year - 1).slice(-2) + '-' + String(year).slice(-2);
};
