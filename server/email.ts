import { Resend } from 'resend';
import { captureTestMagicLink, isTestEmailSenderEnabled } from './test-email';

export function getEmailFrom(): string {
  return process.env.EMAIL_FROM ?? 'Bud Balance <onboarding@resend.dev>';
}

export async function sendMagicLinkEmail(email: string, url: string): Promise<void> {
  if (isTestEmailSenderEnabled()) {
    captureTestMagicLink(email, url);
    return;
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is not set');
  }

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from: getEmailFrom(),
    to: email,
    subject: 'Your sign-in link',
    html: `<!doctype html>
<html><body style="font-family:system-ui,sans-serif;background:#0d0f12;color:#e8ecf1;padding:24px">
<p>Click the link below to sign in. It expires in a few minutes and works once.</p>
<p><a href="${url}" style="color:#3d9b6a">Sign in to Bud Balance</a></p>
<p style="color:#9aa3af;font-size:13px">If you did not request this email, you can ignore it.</p>
</body></html>`,
  });

  if (error) {
    throw new Error(error.message);
  }
}