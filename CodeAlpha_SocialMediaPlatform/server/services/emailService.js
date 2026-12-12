import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

const getTransporter = () => {
  if (!env.smtp.host) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    });
  }
  return transporter;
};

export const sendMail = async ({ to, subject, html, text }) => {
  const transport = getTransporter();

  if (!transport) {
    // eslint-disable-next-line no-console
    console.log(`[email] SMTP not configured. ${subject} -> ${to}`);
    // eslint-disable-next-line no-console
    console.log(text || html);
    return { delivered: false, preview: true };
  }

  await transport.sendMail({
    from: env.smtp.from,
    to,
    subject,
    text,
    html,
  });
  return { delivered: true };
};

export const sendPasswordResetEmail = async (user, url) =>
  sendMail({
    to: user.email,
    subject: 'Reset your ConnectSphere password',
    text: `Hi ${user.name}, reset your password using this link: ${url}\nThis link expires in ${env.resetTokenTtl} minutes.`,
    html: `<p>Hi ${user.name},</p><p>Reset your ConnectSphere password using the link below. It expires in ${env.resetTokenTtl} minutes.</p><p><a href="${url}">Reset password</a></p>`,
  });

export const sendVerificationEmail = async (user, url) =>
  sendMail({
    to: user.email,
    subject: 'Verify your ConnectSphere email',
    text: `Hi ${user.name}, verify your email: ${url}`,
    html: `<p>Hi ${user.name},</p><p>Confirm your email address to unlock everything in ConnectSphere.</p><p><a href="${url}">Verify email</a></p>`,
  });
