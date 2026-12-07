import { isEmailAllowed } from './allowlist';
import { sendMagicLinkEmail } from './email';

export type MagicLinkDelivery = 'sent' | 'suppressed';

export async function deliverMagicLink(email: string, url: string): Promise<MagicLinkDelivery> {
  if (!isEmailAllowed(email)) {
    return 'suppressed';
  }
  await sendMagicLinkEmail(email, url);
  return 'sent';
}