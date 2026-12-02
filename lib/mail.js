const nodemailer = require("nodemailer");
const fs = require("fs");
const { getConfig, CV_PATH } = require("./store");

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function bodyToHtml(body) {
  return String(body)
    .split(/\n{2,}/)
    .map((par) => '<p style="margin:0 0 14px">' + escapeHtml(par).replace(/\n/g, "<br>") + "</p>")
    .join("");
}

function makeTransport() {
  const cfg = getConfig();
  const smtp = cfg.smtp;
  if (!smtp.user || !smtp.pass) {
    throw new Error("SMTP belum lengkap. Isi email Gmail dan App Password di Pengaturan.");
  }
  return nodemailer.createTransport({
    host: smtp.host || "smtp.gmail.com",
    port: Number(smtp.port) || 465,
    secure: Boolean(smtp.secure),
    auth: { user: smtp.user, pass: smtp.pass },
  });
}

async function verifySmtp() {
  const transport = makeTransport();
  await transport.verify();
  return true;
}

const EMAIL_RE = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

function parseEmails(input) {
  if (Array.isArray(input)) input = input.join(",");
  const raw = String(input || "");
  const parts = raw
    .split(/[,;\n]+/)
    .map((s) => s.trim().replace(/^<|>$/g, ""))
    .filter(Boolean);
  const valid = [];
  const invalid = [];
  for (const addr of parts) {
    if (EMAIL_RE.test(addr)) valid.push(addr);
    else invalid.push(addr);
  }
  return { valid: [...new Set(valid)], invalid };
}

async function sendLetter({ to, cc, bcc, subject, body }) {
  const cfg = getConfig();
  const transport = makeTransport();
  const primary = parseEmails(to);
  if (!primary.valid.length) {
    throw new Error(
      primary.invalid.length
        ? "Alamat email tujuan tidak valid: " + primary.invalid.join(", ")
        : "Alamat email tujuan wajib diisi."
    );
  }
  const ccList = parseEmails(cc).valid;
  const bccList = parseEmails(bcc).valid;
  const attachments = [];
  if (fs.existsSync(CV_PATH)) {
    attachments.push({
      filename: cfg.cvName || "CV.pdf",
      path: CV_PATH,
      contentType: "application/pdf",
    });
  }
  const fromName = cfg.profile.name || cfg.smtp.user;
  const info = await transport.sendMail({
    from: '"' + fromName + '" <' + cfg.smtp.user + ">",
    to: primary.valid.join(", "),
    cc: ccList.length ? ccList.join(", ") : undefined,
    bcc: bccList.length ? bccList.join(", ") : undefined,
    subject,
    text: body,
    html:
      '<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#232323;max-width:600px">' +
      bodyToHtml(body) +
      "</div>",
    attachments,
  });
  return {
    messageId: info.messageId,
    attachments: attachments.length,
    recipients: [...primary.valid, ...ccList, ...bccList],
    invalid: primary.invalid,
  };
}

module.exports = { sendLetter, verifySmtp, bodyToHtml, parseEmails };
