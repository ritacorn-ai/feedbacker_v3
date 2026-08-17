/**
 * Feedbacker → Google Sheet «Feedbacker_V3»
 *
 * Колонки: Project | Designer_va | Mark | Comment | sent | Designer_web | mark_description
 *
 * sent: Date (не текст) + проверка данных с календарём на столбце E.
 *
 * После вставки кода:
 * 1. Сохранить → Развернуть → Новое развёртывание (веб-приложение, доступ «Все»)
 * 2. Один раз открыть URL: .../exec?action=setup
 *    (или выполнить setupFeedbackerSheet в редакторе)
 * 3. При необходимости testSentWrite / testLivePayload
 */

var SPREADSHEET_ID = '1Zep-v3wXnR31nM9WYmxHZanhJc1ftj9HyWqXtyXRf_4';
var SHEET_NAME = 'Feedbacker_V3';
var SENT_COL = 5;
var SENT_FORMAT = 'dd.mm.yyyy hh:mm';
var SHEET_READY_KEY = 'sheetReady_v6';

var GRAPH_DESIGNER_NAMES = {
  'Дарья Джафарова': true,
  'Елизавета Тимонина': true,
  'Елена Вылейко': true,
  'Анна Ткаченко': true,
  'Анна Евдокимова': true,
};

var WEB_DESIGNER_NAMES = {
  'Глеб Любавский': true,
  'Констанин Курылев': true,
  'Александр Кравец': true,
  'Александр Чулин': true,
  'Александр Зюзиков': true,
  'Вадим Пьявкин': true,
  'Арсений Логачев': true,
  'Евгения Балашова': true,
  'Мария Первакова': true,
  'Маргарита Пазынюк': true,
  'Павел Медников': true,
  'Екатерина Фатеева': true,
  'Сергей Губерин': true,
  'Вероника Конева': true,
  'Камила Гилязетдинова': true,
};

function doPost(e) {
  try {
    ensureSheetReady_();
    var data = parseRequest_(e);
    appendRow_(data);
    return json_({ result: 'success' });
  } catch (error) {
    return json_({ result: 'error', error: String(error) });
  }
}

function doGet(e) {
  try {
    if (e && e.parameter && e.parameter.action === 'setup') {
      setupFeedbackerSheet();
      PropertiesService.getScriptProperties().setProperty(SHEET_READY_KEY, '1');
      return json_({ result: 'ok', message: 'Feedbacker V3 sheet configured (sent column + calendar)' });
    }

    ensureSheetReady_();
    var data = parseRequest_(e);
    if (hasPayload_(data)) {
      appendRow_(data);
      return json_({ result: 'success' });
    }
    return json_({ result: 'ok', message: 'Feedbacker V3 Sheets bridge is live' });
  } catch (error) {
    return json_({ result: 'error', error: String(error) });
  }
}

function hasPayload_(data) {
  return !!(
    data.Name ||
    data.Project ||
    data.Comment ||
    data.Mark ||
    data.Mark_description
  );
}

function parseRequest_(e) {
  var data = {};

  if (e && e.postData && e.postData.contents) {
    try {
      data = JSON.parse(e.postData.contents);
    } catch (ignore) {
      data = {};
    }
  }

  if (e && e.parameter) {
    data.Name = data.Name || e.parameter.Name || '';
    data.Project = data.Project || e.parameter.Project || '';
    data.Comment = data.Comment || e.parameter.Comment || '';
    data.Mark = data.Mark || e.parameter.Mark || '';
    data.Mark_description =
      data.Mark_description || e.parameter.Mark_description || '';
    data.sent = data.sent || e.parameter.sent || '';
  }

  return {
    Name: String(data.Name || '').trim(),
    Project: String(data.Project || '').trim(),
    Comment: String(data.Comment || '').trim(),
    Mark: data.Mark === '' || data.Mark == null ? '' : Number(data.Mark),
    Mark_description: String(data.Mark_description || '').trim(),
    sent: String(data.sent || '').trim(),
  };
}

function parseSentDate_(raw) {
  if (!raw) return null;

  var tz = Session.getScriptTimeZone() || 'Europe/Moscow';
  var text = String(raw).trim();

  if (raw instanceof Date && !isNaN(raw.getTime())) return raw;

  try {
    return Utilities.parseDate(text, tz, 'dd.MM.yyyy HH:mm');
  } catch (ignore) {}

  try {
    return Utilities.parseDate(text, tz, 'd.M.yyyy H:mm');
  } catch (ignore2) {}

  return null;
}

function resolveSentValue_(rawSent) {
  var parsed = parseSentDate_(rawSent);
  if (parsed instanceof Date && !isNaN(parsed.getTime())) return parsed;
  return new Date();
}

function splitDesigner_(fullName) {
  var designerVa = '';
  var designerWeb = '';

  if (!fullName) {
    return { designerVa: designerVa, designerWeb: designerWeb };
  }

  if (GRAPH_DESIGNER_NAMES[fullName]) {
    designerVa = fullName;
  } else if (WEB_DESIGNER_NAMES[fullName]) {
    designerWeb = fullName;
  } else {
    designerWeb = fullName;
  }

  return { designerVa: designerVa, designerWeb: designerWeb };
}

/** Первый запрос после деплоя: формат + календарь + конвертация старых текстовых дат */
function ensureSheetReady_() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty(SHEET_READY_KEY) === '1') return;
  setupFeedbackerSheet();
  props.setProperty(SHEET_READY_KEY, '1');
}

/**
 * Один раз настроить столбец sent: формат даты + проверка с календарём.
 * Или откройте .../exec?action=setup
 */
function setupFeedbackerSheet() {
  var sheet = getSheet_();
  clearMisappliedValidation_(sheet);
  configureSentColumn_(sheet, true);
  fixExistingSentCells_(sheet);
  SpreadsheetApp.flush();
}

/** getRange(row, col, numRows, numCols) — только столбец sent, строки 2…endRow */
function sentColumnRange_(sheet, endRow) {
  var numRows = Math.max(endRow - 1, 1);
  return sheet.getRange(2, SENT_COL, numRows, 1);
}

/** Убрать ошибочную проверку «дата» с F–I (если попала из старого бага) */
function clearMisappliedValidation_(sheet) {
  var endRow = Math.max(sheet.getLastRow(), 2) + 100;
  var numRows = Math.max(endRow - 1, 1);
  for (var col = 6; col <= 9; col++) {
    sheet.getRange(2, col, numRows, 1).clearDataValidations();
  }
}

function getSheet_() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    throw new Error('Лист «' + SHEET_NAME + '» не найден');
  }
  return sheet;
}

function configureSentColumn_(sheet, force) {
  var props = PropertiesService.getScriptProperties();
  var key = 'sentColumnConfigured_v6';
  if (!force && props.getProperty(key) === '1') return;

  var lastRow = Math.max(sheet.getLastRow(), 2);
  var endRow = Math.max(lastRow + 100, 500);
  var range = sentColumnRange_(sheet, endRow);

  range.setNumberFormat(SENT_FORMAT);

  // Календарь в UI Google Sheets появляется при проверке «дата».
  // Скрипт пишет Date — правило не блокирует запись.
  var rule = SpreadsheetApp.newDataValidation()
    .requireDateBetween(new Date(2020, 0, 1), new Date(2040, 11, 31))
    .setAllowInvalid(false)
    .build();

  range.setDataValidation(rule);
  props.setProperty(key, '1');
}

function fixExistingSentCells_(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  var range = sentColumnRange_(sheet, lastRow);
  var values = range.getValues();
  var displays = range.getDisplayValues();
  var changed = false;

  for (var i = 0; i < values.length; i++) {
    var cell = values[i][0];
    if (cell instanceof Date && !isNaN(cell.getTime())) continue;

    var parsed = parseSentDate_(cell) || parseSentDate_(displays[i][0]);
    if (parsed) {
      values[i][0] = parsed;
      changed = true;
    }
  }

  if (changed) {
    range.setValues(values);
  }
  range.setNumberFormat(SENT_FORMAT);
}

function writeSentCell_(sheet, row, sentValue) {
  var sentCell = sheet.getRange(row, SENT_COL);
  sentCell.clearContent();
  sentCell.setValue(sentValue);
  sentCell.setNumberFormat(SENT_FORMAT);
}

function appendRow_(data) {
  var sheet = getSheet_();
  configureSentColumn_(sheet, false);

  var sentValue = resolveSentValue_(data.sent);
  var designers = splitDesigner_(data.Name);
  var lastRow = sheet.getLastRow() + 1;

  // sent пишем отдельно setValue(Date) — так Sheets хранит serial date, а не текст
  sheet.getRange(lastRow, 1, 1, 4).setValues([
    [data.Project, designers.designerVa, data.Mark, data.Comment],
  ]);
  sheet.getRange(lastRow, 6, 1, 2).setValues([
    [designers.designerWeb, data.Mark_description],
  ]);
  writeSentCell_(sheet, lastRow, sentValue);
  SpreadsheetApp.flush();
}

function testSentWrite() {
  appendRow_({
    Name: 'Маргарита Пазынюк',
    Project: 'TEST-DATE-' + Utilities.formatDate(new Date(), 'GMT+3', 'HHmmss'),
    Comment: 'проверка sent как Date + календарь',
    Mark: 5,
    Mark_description: 'Тест Apps Script',
    sent: Utilities.formatDate(
      new Date(),
      Session.getScriptTimeZone() || 'Europe/Moscow',
      'dd.MM.yyyy HH:mm'
    ),
  });
}

/** Имитирует POST с live-формы фидбекера */
function testLivePayload() {
  appendRow_({
    Name: 'Маргарита Пазынюк',
    Project: 'LIVE-TEST-' + Utilities.formatDate(new Date(), 'GMT+3', 'HHmmss'),
    Comment: 'тестовая оценка',
    Mark: 4,
    Mark_description: 'Выше ожиданий',
    sent: Utilities.formatDate(
      new Date(),
      Session.getScriptTimeZone() || 'Europe/Moscow',
      'dd.MM.yyyy HH:mm'
    ),
  });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
