import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let cachedTransporter = null;

export const isSmtpConfigured = () => {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD);
};

const getTransporter = () => {
  if (!isSmtpConfigured()) return null;
  if (cachedTransporter) return cachedTransporter;

  cachedTransporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: Number(env.SMTP_PORT) || 587,
    secure: Number(env.SMTP_PORT) === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASSWORD
    }
  });

  return cachedTransporter;
};

export const sendRegistrationConfirmationEmail = async ({
  to,
  participantName,
  eventTitle,
  eventDate,
  startTime,
  endTime,
  venue,
  ticketCategoryName,
  registrationCode,
  organizerName
}) => {
  if (!to) return { sent: false, reason: 'No recipient email provided' };

  const transporter = getTransporter();
  if (!transporter) {
    if (env.NODE_ENV === 'development') {
      console.log(
        `[Mailer] SMTP not configured. Confirmation email skipped for ${to} (Registration ID: ${registrationCode})`
      );
    }
    return { sent: false, reason: 'SMTP not configured' };
  }

  const formattedDate = new Date(eventDate).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #0f172a; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;">
      <h2 style="margin: 0 0 8px; color: #4f46e5;">Registration Confirmed</h2>
      <p style="margin: 0 0 20px; color: #475569;">Hi ${participantName || 'there'}, your registration for <strong>${eventTitle}</strong> is confirmed.</p>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
        <p style="margin: 0 0 8px;"><strong>Registration ID:</strong> <span style="font-family: monospace; color: #4f46e5;">${registrationCode}</span></p>
        <p style="margin: 0 0 8px;"><strong>Ticket Pass:</strong> ${ticketCategoryName}</p>
        <p style="margin: 0 0 8px;"><strong>Date & Time:</strong> ${formattedDate} (${startTime} – ${endTime})</p>
        <p style="margin: 0;"><strong>Venue / Access:</strong> ${venue}</p>
      </div>
      <p style="margin: 0; font-size: 13px; color: #64748b;">Hosted by ${organizerName || 'Event Organizer'}. Please keep your Registration ID handy for event check-in.</p>
    </div>
  `;

  try {
    const info = await transporter.sendMail({
      from: env.EMAIL_FROM || env.SMTP_USER,
      to,
      subject: `Registration Confirmed: ${eventTitle} (${registrationCode})`,
      html
    });
    return { sent: true, messageId: info.messageId };
  } catch (error) {
    console.error('[Mailer] Failed to send confirmation email:', error.message);
    return { sent: false, reason: error.message };
  }
};
