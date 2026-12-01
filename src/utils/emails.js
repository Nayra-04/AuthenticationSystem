import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const transporter = nodemailer.createTransport({
  host: env.mail.host,
  port: env.mail.port,
  secure: env.mail.port === 465,
  auth: {
    user: env.mail.user,
    pass: env.mail.pass,
  },
});

export const sendEmail = async ({ to, subject, text, html }) => {
  return transporter.sendMail({
    from: env.mail.from,
    to,
    subject,
    text,
    html,
  });
};

export const sendVerificationEmail = async (email, token) => {
  const verificationUrl = `${env.clientUrl}/verify-email?token=${encodeURIComponent(token)}`;

  await sendEmail({
    to: email,
    subject: 'Verify your email address',

    text: `Please verify your email using this link: ${verificationUrl}`,

    html: `
      <h2>Verify Your Email</h2>
      <p>Please click the link below to verify your email address:</p>
      <a href="${verificationUrl}">Verify Email</a>
      <p>This link expires in 24 hours.</p>
    `,
  });
};

export const sendPasswordResetEmail = async (email, token) => {
  const resetUrl = `${env.clientUrl}/reset-password?token=${encodeURIComponent(token)}`;

  await sendEmail({
    to: email,
    subject: 'Reset Your Password',
    text: `You requested a password reset. Use this link to reset your password: ${resetUrl}

This link expires in 30 minutes.

If you did not request this, please ignore this email.`,
    html: `
      <h2>Reset Your Password</h2>
      <p>You requested to reset your password.</p>
      <p>Click the link below to choose a new password:</p>
      <a href="${resetUrl}">Reset Password</a>
      <p>This link expires in 30 minutes.</p>
      <p>If you did not request this, please ignore this email.</p>
    `,
  });
};
