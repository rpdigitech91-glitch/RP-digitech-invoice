/**
 * RP Digitech Invoice App — Cloud storage backend
 * -------------------------------------------------
 * This script turns a Google Sheet into a simple database for the
 * invoice app, so data is safe in your Google Drive and accessible
 * from any device.
 *
 * SECURITY: Every request must include a valid Firebase Auth ID token
 * (idToken). This script verifies that token with Google's own servers
 * before touching the Sheet, so even if someone finds this script's URL,
 * they cannot read or write data unless they are actually logged in to
 * your app.
 *
 * SETUP:
 * 1. Go to sheets.google.com, create a new blank spreadsheet.
 *    Name it e.g. "RP Digitech Invoice Data".
 * 2. In the sheet, go to Extensions > Apps Script.
 * 3. Delete any starter code in the editor, paste this entire file instead.
 * 4. Below, set FIREBASE_API_KEY to the same "apiKey" value from your
 *    src/firebase.js file (this is a public identifier, not a secret —
 *    safe to have here).
 * 5. Click the "Save" (disk) icon.
 * 6. Click "Deploy" (top right) > "New deployment".
 * 7. Click the gear icon next to "Select type" > choose "Web app".
 * 8. Fill in:
 *      - Description: anything, e.g. "invoice data api"
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 9. Click "Deploy". Google will ask you to authorize — click through
 *    "Advanced" > "Go to project (unsafe)" if it warns you (this is
 *    normal for your own scripts) and allow access.
 * 10. Copy the "Web app URL" it gives you (ends in /exec).
 * 11. Paste that URL into the invoice app's Business Profile screen,
 *     in the "Cloud Sync URL" field.
 *
 * If you ever update this script's code, you must create a **new
 * deployment version** (Deploy > Manage deployments > edit > New version)
 * for the changes to actually go live on the same URL.
 */

const SHEET_NAME = "Data";
const FIREBASE_API_KEY = "AIzaSyDIEgIFicC2Q3Tbn7XmqcRqGBApfDy2o10"; // same as apiKey in src/firebase.js

function verifyToken_(idToken) {
  if (!idToken) return false;
  try {
    const res = UrlFetchApp.fetch(
      "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + FIREBASE_API_KEY,
      {
        method: "post",
        contentType: "application/json",
        payload: JSON.stringify({ idToken: idToken }),
        muteHttpExceptions: true,
      }
    );
    const data = JSON.parse(res.getContentText());
    return !!(data.users && data.users.length > 0);
  } catch (err) {
    return false;
  }
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(["key", "value", "updatedAt"]);
  }
  return sheet;
}

function findRow_(sheet, key) {
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === key) return i + 1; // 1-indexed row number
  }
  return -1;
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doGet(e) {
  if (!verifyToken_(e.parameter.idToken)) {
    return jsonResponse_({ error: "Unauthorized" });
  }

  const action = e.parameter.action;
  const sheet = getSheet_();

  if (action === "get") {
    const row = findRow_(sheet, e.parameter.key);
    if (row === -1) return jsonResponse_({ found: false });
    const value = sheet.getRange(row, 2).getValue();
    return jsonResponse_({ found: true, key: e.parameter.key, value: String(value) });
  }

  if (action === "list") {
    const prefix = e.parameter.prefix || "";
    const data = sheet.getDataRange().getValues();
    const keys = [];
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]).startsWith(prefix)) keys.push(data[i][0]);
    }
    return jsonResponse_({ keys });
  }

  return jsonResponse_({ error: "Unknown action" });
}

function doPost(e) {
  const body = JSON.parse(e.postData.contents);

  if (!verifyToken_(body.idToken)) {
    return jsonResponse_({ error: "Unauthorized" });
  }

  const sheet = getSheet_();

  if (body.action === "set") {
    const row = findRow_(sheet, body.key);
    const now = new Date().toISOString();
    if (row === -1) {
      sheet.appendRow([body.key, body.value, now]);
    } else {
      sheet.getRange(row, 2, 1, 2).setValues([[body.value, now]]);
    }
    return jsonResponse_({ success: true });
  }

  if (body.action === "delete") {
    const row = findRow_(sheet, body.key);
    if (row !== -1) sheet.deleteRow(row);
    return jsonResponse_({ success: true });
  }

  return jsonResponse_({ error: "Unknown action" });
}
