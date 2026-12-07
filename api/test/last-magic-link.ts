import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  clearTestMagicLinks,
  getLastTestMagicLink,
  isTestEmailSenderEnabled,
} from '../../server/test-email';

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'DELETE') {
    if (process.env.VERCEL_ENV === 'production' || !isTestEmailSenderEnabled()) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    clearTestMagicLinks();
    res.status(204).end();
    return;
  }
  if (process.env.VERCEL_ENV === 'production' || !isTestEmailSenderEnabled()) {
    res.status(404).json({ error: 'Not found' });
    return;
  }

  const link = getLastTestMagicLink();
  if (!link) {
    res.status(404).json({ error: 'No magic link captured yet' });
    return;
  }

  res.status(200).json(link);
}