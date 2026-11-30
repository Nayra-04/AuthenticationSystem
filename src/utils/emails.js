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
