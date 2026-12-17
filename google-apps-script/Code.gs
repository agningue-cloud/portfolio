/**
 * Portfolio contact form -> Google Sheet + email
 *
 * Where this goes: in your Google Sheet, Extensions > Apps Script.
 * Paste this whole file there (replace what is already in Code.gs).
 *
 * What it does every time someone clicks "Send" on your website:
 *   1. adds a row to the "Messages" tab: date, name, email, message
 *   2. emails you the message (press Reply to answer the visitor directly)
 *
 * Download the spreadsheet as Excel at any time:
 *   File > Download > Microsoft Excel (.xlsx)
 */

// ===== CHANGE THIS: the address that receives the messages =====
const MY_EMAIL = "gninguealiou102@gmail.com";

const SHEET_NAME = "Messages";
const HEADERS = ["Date", "Name", "Email", "Message"];

/**
 * Run this once from the editor (select "setup" > Run).
 * It creates the "Messages" tab and asks you for permission
 * to use your spreadsheet and send email.
 */
function setup() {
  getSheet_();
  MailApp.getRemainingDailyQuota(); // makes Google ask for the email permission now
}

/** Called by the website each time the form is sent. */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000); // two messages at the same moment never overwrite each other

  try {
    const p = (e && e.parameter) || {};

    // spam trap: real visitors never fill the hidden "website" field
    if (p.website) return reply_({ ok: true });

    const name = clean_(p.name, 100);
    const email = clean_(p.email, 200);
    const message = clean_(p.message, 5000);

    if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return reply_({ ok: false, error: "Missing or invalid fields" });
    }

    // 1. save it in the spreadsheet
    getSheet_().appendRow([new Date(), safeCell_(name), safeCell_(email), safeCell_(message)]);

    // 2. email it to you
    MailApp.sendEmail({
      to: MY_EMAIL,
      replyTo: email,
      subject: "Portfolio message from " + name,
      body:
        "You have a new message from your portfolio.\n\n" +
        "Name: " + name + "\n" +
        "Email: " + email + "\n\n" +
        "Message:\n" + message + "\n\n" +
        "All messages: " + SpreadsheetApp.getActiveSpreadsheet().getUrl(),
    });

    return reply_({ ok: true });
  } catch (err) {
    console.error(err);
    return reply_({ ok: false, error: "Server error" });
  } finally {
    lock.releaseLock();
  }
}

/** The "Messages" tab, created with a bold header row the first time. */
function getSheet_() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 160);
    sheet.setColumnWidth(2, 180);
    sheet.setColumnWidth(3, 240);
    sheet.setColumnWidth(4, 480);
    sheet.getRange("A:A").setNumberFormat("yyyy-mm-dd hh:mm");
    sheet.getRange("D:D").setWrap(true);
  }
  return sheet;
}

/** Trim the text and cut it to a maximum length. */
function clean_(value, maxLength) {
  return String(value || "").trim().slice(0, maxLength);
}

/** Text starting with = + - @ would run as a formula in the sheet: store it as plain text. */
function safeCell_(text) {
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

/** JSON answer the website reads ({ ok: true } or { ok: false, error: "..." }). */
function reply_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
