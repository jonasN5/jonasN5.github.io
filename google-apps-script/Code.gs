/**
 * Recettes Familiales — reader tips & comments backend.
 *
 * Paste this whole file into the Apps Script editor of a Google Sheet
 * (Extensions → Apps Script), then Deploy → New deployment → Web app,
 * "Execute as: Me", "Who has access: Anyone". Copy the /exec URL into
 * COMMENTS_API_URL in src/lib/comments.ts.
 *
 * Storage: sheet "Commentaires", one row per entry:
 *   id | recette | type | nom | message | date | visible
 * Moderation: delete a row, or set "visible" to FALSE to hide it.
 * After editing this code: Deploy → Manage deployments → Edit → New version
 * (keeps the same URL).
 */

var SHEET_NAME = 'Commentaires';
var HEADERS = ['id', 'recette', 'type', 'nom', 'message', 'date', 'visible'];
var SITE_INDEX_URL = 'https://jonasn5.github.io/data/recipes/index.json';
var MAX_NAME = 60;
var MAX_TEXT = 2000;
var MAX_POSTS_PER_HOUR = 30; // whole site, spam brake

function doGet(e) {
  var slug = String((e && e.parameter && e.parameter.recette) || '');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return json_({ ok: false, error: 'bad_slug' });
  var rows = sheet_().getDataRange().getValues().slice(1);
  var comments = rows
    .filter(function (r) { return r[1] === slug && r[6] !== false && String(r[6]).toUpperCase() !== 'FALSE'; })
    .map(toEntry_);
  return json_({ ok: true, comments: comments });
}

function doPost(e) {
  var body;
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, error: 'bad_json' });
  }

  // Honeypot: real visitors never see/fill this field.
  if (body.website) return json_({ ok: true, comment: null });

  var slug = clean_(body.recette).toLowerCase();
  var name = clean_(body.nom).replace(/\s+/g, ' ');
  var text = clean_(body.message).replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n');
  var kind = body.type === 'tip' ? 'tip' : 'comment';

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !recipeExists_(slug)) return json_({ ok: false, error: 'bad_slug' });
  if (!name) return json_({ ok: false, error: 'name_required' });
  if (name.length > MAX_NAME) return json_({ ok: false, error: 'name_too_long' });
  if (!text) return json_({ ok: false, error: 'text_required' });
  if (text.length > MAX_TEXT) return json_({ ok: false, error: 'text_too_long' });

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var cache = CacheService.getScriptCache();
    var hourKey = 'posts-' + Math.floor(Date.now() / 3600000);
    var count = Number(cache.get(hourKey) || 0);
    if (count >= MAX_POSTS_PER_HOUR) return json_({ ok: false, error: 'rate_limited' });
    cache.put(hourKey, String(count + 1), 3700);

    // Leading apostrophe stops the Sheet from treating "=..." as a formula.
    var safe = function (s) { return /^[=+\-@]/.test(s) ? "'" + s : s; };
    var row = [Utilities.getUuid(), slug, kind, safe(name), safe(text), new Date().toISOString(), true];
    sheet_().appendRow(row);
    return json_({ ok: true, comment: toEntry_(row) });
  } finally {
    lock.releaseLock();
  }
}

function toEntry_(r) {
  var unquote = function (s) { return String(s).replace(/^'/, ''); };
  var date = r[5] instanceof Date ? r[5].toISOString() : String(r[5]);
  return { id: String(r[0]), kind: r[2] === 'tip' ? 'tip' : 'comment', name: unquote(r[3]), text: unquote(r[4]), date: date };
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function recipeExists_(slug) {
  var cache = CacheService.getScriptCache();
  var slugs = cache.get('slugs');
  if (!slugs) {
    var res = UrlFetchApp.fetch(SITE_INDEX_URL, { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) return true; // site unreachable: don't block posting
    slugs = JSON.stringify(JSON.parse(res.getContentText()).map(function (r) { return r.slug; }));
    cache.put('slugs', slugs, 600);
  }
  return JSON.parse(slugs).indexOf(slug) !== -1;
}

function clean_(v) {
  return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Run once from the editor (▶ setup) to create the sheet and grant permissions. */
function setup() {
  sheet_();
  recipeExists_('test');
}
