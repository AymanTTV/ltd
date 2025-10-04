// src/utils/emailService.ts
// Robust EmailJS sender that supports multiple possible "to" keys.
// Requires these envs:
//   VITE_EMAILJS_SERVICE_ID
//   VITE_EMAILJS_TEMPLATE_ID
//   VITE_EMAILJS_PUBLIC_KEY
//
// Usage:
//   await sendEmail({ to_email, to_name, subject, message })

export class EmailJSResponseStatus extends Error {
  status: number;
  text: string;
  constructor(status: number, text: string) {
    super(text);
    this.status = status;
    this.text = text;
  }
}

type SendEmailArgs = {
  to_email: string;
  to_name?: string;
  subject: string;
  message: string; // plain text / HTML (per your template)
};

const EMAILJS_ENDPOINT = 'https://api.emailjs.com/api/v1.0/email/send';

function buildPayload(
  toEmail: string,
  toName: string | undefined,
  subject: string,
  message: string,
  variant: 'broad' | 'alt'
) {
  // "broad": fill many likely keys (covers most templates)
  // "alt":   a slimmer fallback variant
  const template_params =
    variant === 'broad'
      ? {
          // common keys we see across EmailJS templates
          to_email: toEmail,
          to: toEmail,
          user_email: toEmail,
          recipient: toEmail,
          toAddress: toEmail,
          reply_to: toEmail,

          to_name: toName || '',
          name: toName || '',

          subject,
          message,        // many templates use 'message'
          message_html: message, // some use 'message_html'
          content: message,      // defensive
        }
      : {
          to_email: toEmail,
          to_name: toName || '',
          subject,
          message,
        };

  return {
    service_id: import.meta.env.VITE_EMAILJS_SERVICE_ID,
    template_id: import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
    user_id: import.meta.env.VITE_EMAILJS_PUBLIC_KEY,
    template_params,
  };
}

export async function sendEmail(args: SendEmailArgs): Promise<void> {
  const { to_email, to_name, subject, message } = args;

  if (!to_email || !to_email.includes('@')) {
    throw new EmailJSResponseStatus(422, 'Recipient email missing/invalid');
  }

  const headers = { 'Content-Type': 'application/json' };

  // First attempt: broad parameter fill (covers unknown template variable names)
  let res = await fetch(EMAILJS_ENDPOINT, {
    method: 'POST',
    headers,
    body: JSON.stringify(buildPayload(to_email, to_name, subject, message, 'broad')),
  });

  if (res.ok) return;

  const firstText = await res.text().catch(() => '');
  // If 422, try a simpler alt payload (some templates reject extra fields)
  if (res.status === 422) {
    res = await fetch(EMAILJS_ENDPOINT, {
      method: 'POST',
      headers,
      body: JSON.stringify(buildPayload(to_email, to_name, subject, message, 'alt')),
    });
    if (res.ok) return;
    const secondText = await res.text().catch(() => '');
    throw new EmailJSResponseStatus(res.status, secondText || firstText || 'EmailJS failed');
  }

  throw new EmailJSResponseStatus(res.status, firstText || 'EmailJS failed');
}
