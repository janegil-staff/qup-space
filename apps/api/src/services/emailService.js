// apps/api/src/services/emailService.js
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

/** Emails sent while NODE_ENV=test, so tests can read links from them. */
export const sentEmails = [];

let transport = null;
function getTransport() {
  if (!env.SMTP_HOST) return null;
  transport ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
  return transport;
}

export async function sendEmail({ to, subject, text, html }) {
  if (env.isTest) {
    sentEmails.push({ to, subject, text, html });
    return;
  }
  const t = getTransport();
  if (!t) {
    console.log(`\n📧 Email to ${to}\n   Subject: ${subject}\n${text.replace(/^/gm, '   ')}\n`);
    return;
  }
  await t.sendMail({ from: env.EMAIL_FROM, to, subject, text, html });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function layout(title, body, buttonText, url) {
  return `<!doctype html><html><body style="margin:0;background:#f5f6f8;font-family:Inter,Segoe UI,Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px">
<table width="480" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;padding:32px">
<tr><td style="font-size:20px;font-weight:600;color:#111827">${title}</td></tr>
<tr><td style="padding:12px 0 24px;font-size:15px;line-height:1.6;color:#4b5563">${body}</td></tr>
<tr><td><a href="${url}" style="display:inline-block;background:#4f46e5;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600">${buttonText}</a></td></tr>
<tr><td style="padding-top:24px;font-size:12px;color:#9ca3af">If the button doesn't work, open this link:<br>${url}</td></tr>
</table></td></tr></table></body></html>`;
}

export function sendVerificationEmail(user, token) {
  const url = `${env.WEB_URL}/verify-email?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to: user.email,
    subject: 'Verify your email for Qup Space',
    text: `Hi ${user.name},\n\nConfirm your email address:\n${url}\n\nThe link is valid for 24 hours.`,
    html: layout(
      'Verify your email',
      `Hi ${escapeHtml(user.name)}, confirm your email address to finish setting up Qup Space. The link is valid for 24 hours.`,
      'Verify email',
      url,
    ),
  });
}

export function sendPasswordResetEmail(user, token) {
  const url = `${env.WEB_URL}/reset-password?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to: user.email,
    subject: 'Reset your Qup Space password',
    text: `Hi ${user.name},\n\nReset your password:\n${url}\n\nThe link is valid for 1 hour. If you didn't ask for this, ignore this email.`,
    html: layout(
      'Reset your password',
      `Hi ${escapeHtml(user.name)}, click the button to choose a new password. The link is valid for 1 hour. If you didn't ask for this, you can ignore this email.`,
      'Reset password',
      url,
    ),
  });
}

export function sendInviteEmail({ email, role, workspace, inviter, token }) {
  const url = `${env.WEB_URL}/invite?token=${encodeURIComponent(token)}`;
  const article = role === 'admin' ? 'an' : 'a';
  return sendEmail({
    to: email,
    subject: `${inviter.name} invited you to ${workspace.name} on Qup Space`,
    text: `${inviter.name} invited you to join ${workspace.name} on Qup Space as ${article} ${role}.\n\nAccept the invite:\n${url}\n\nThe invite is valid for 7 days.`,
    html: layout(
      `Join ${escapeHtml(workspace.name)}`,
      `${escapeHtml(inviter.name)} invited you to join <strong>${escapeHtml(workspace.name)}</strong> on Qup Space as ${article} ${role}. The invite is valid for 7 days.`,
      'Accept invite',
      url,
    ),
  });
}

export function sendEmailChangeEmail(user, newEmail, token) {
  const url = `${env.WEB_URL}/confirm-email?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to: newEmail,
    subject: 'Confirm your new email for Qup Space',
    text: `Hi ${user.name},\n\nConfirm that you want to use this address for Qup Space:\n${url}\n\nThe link is valid for 24 hours. If you didn't ask for this, ignore this email.`,
    html: layout(
      'Confirm your new email',
      `Hi ${escapeHtml(user.name)}, confirm that you want to use <strong>${escapeHtml(newEmail)}</strong> for Qup Space. The link is valid for 24 hours. If you didn't ask for this, you can ignore this email.`,
      'Confirm email',
      url,
    ),
  });
}

/** Sent to the old address when someone asks to change it, in case it wasn't the owner. */
export function sendEmailChangeNotice(user, newEmail) {
  const url = `${env.WEB_URL}/forgot-password`;
  return sendEmail({
    to: user.email,
    subject: 'Your Qup Space email is being changed',
    text: `Hi ${user.name},\n\nSomeone asked to change the email on your Qup Space account to ${newEmail}. The change happens when the new address is confirmed.\n\nIf this wasn't you, reset your password now:\n${url}`,
    html: layout(
      'Your email is being changed',
      `Hi ${escapeHtml(user.name)}, someone asked to change the email on your Qup Space account to <strong>${escapeHtml(newEmail)}</strong>. The change happens when the new address is confirmed. If this wasn't you, reset your password now.`,
      'Reset password',
      url,
    ),
  });
}

export function sendPasswordChangedEmail(user) {
  const url = `${env.WEB_URL}/forgot-password`;
  return sendEmail({
    to: user.email,
    subject: 'Your Qup Space password was changed',
    text: `Hi ${user.name},\n\nYour password was just changed, and your other devices were logged out.\n\nIf this wasn't you, reset your password now:\n${url}`,
    html: layout(
      'Your password was changed',
      `Hi ${escapeHtml(user.name)}, your password was just changed, and your other devices were logged out. If this wasn't you, reset your password now.`,
      'Reset password',
      url,
    ),
  });
}

export function sendAccountDeletedEmail({ name, email }) {
  return sendEmail({
    to: email,
    subject: 'Your Qup Space account was deleted',
    text: `Hi ${name},\n\nYour Qup Space account and personal data have been deleted. Thanks for trying Qup Space.\n\nYou're always welcome back:\n${env.WEB_URL}`,
    html: layout(
      'Your account was deleted',
      `Hi ${escapeHtml(name)}, your Qup Space account and personal data have been deleted. Thanks for trying Qup Space, and you're always welcome back.`,
      'Visit Qup Space',
      env.WEB_URL,
    ),
  });
}

/** Sent to the moderation inbox (REPORTS_EMAIL) when someone reports a comment or a person. */
export function sendReportEmail({ report, reporter, targetName, workspaceName }) {
  const to = process.env.REPORTS_EMAIL;
  if (!to) {
    if (!env.isTest) console.warn(`⚠️  Report ${report.id} saved, but REPORTS_EMAIL is not set.`);
    return Promise.resolve();
  }
  const rows = [
    ['Reason', report.reason],
    ['Reported', `${report.targetType} by ${targetName ?? 'unknown'} (${report.targetUser ?? '-'})`],
    ['Workspace', `${workspaceName} (${report.workspace})`],
    ['Reporter', `${reporter.name} <${reporter.email}> (${reporter._id})`],
    ['Details', report.details || '-'],
    ['Content', report.snapshot ?? '-'],
    ['Report id', report.id],
  ];
  return sendEmail({
    to,
    subject: `[Qup Space] New report: ${report.reason} (${report.targetType})`,
    text: `${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nRespond within 24 hours.`,
    html: layout(
      'New report',
      rows.map(([k, v]) => `<strong>${escapeHtml(k)}:</strong> ${escapeHtml(v)}`).join('<br>'),
      'Open Qup Space',
      env.WEB_URL,
    ),
  });
}
