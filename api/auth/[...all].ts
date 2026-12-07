import { toNodeHandler } from 'better-auth/node';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { auth } from '../../server/auth';

const handler = toNodeHandler(auth);

export default function authHandler(req: VercelRequest, res: VercelResponse) {
  return handler(req, res);
}

export const config = {
  api: {
    bodyParser: false,
  },
};