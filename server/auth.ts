import { betterAuth } from 'better-auth';
import { magicLink } from 'better-auth/plugins';
import { APIError } from 'better-auth/api';
import { isEmailAllowed } from './allowlist';
import { getPool } from './db';
import { deliverMagicLink } from './magic-link-policy';
import { assertTestEmailSenderDisabledInProduction } from './test-email';

assertTestEmailSenderDisabledInProduction();

const sessionExpiresSec = 60 * 60 * 24 * 30;
const sessionUpdateAgeSec = 60 * 60 * 24 * 7;

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  database: getPool(),
  emailAndPassword: {
    enabled: false,
  },
  session: {
    expiresIn: sessionExpiresSec,
    updateAge: sessionUpdateAgeSec,
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (!isEmailAllowed(user.email)) {
            throw new APIError('FORBIDDEN', {
              message: 'Sign-in is not available for this email.',
            });
          }
          return { data: user };
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const pool = getPool();
          const result = await pool.query<{ email: string }>(
            'SELECT email FROM "user" WHERE id = $1',
            [session.userId],
          );
          const email = result.rows[0]?.email;
          if (!email || !isEmailAllowed(email)) {
            throw new APIError('FORBIDDEN', {
              message: 'Sign-in is not available for this account.',
            });
          }
          return { data: session };
        },
      },
    },
  },
  plugins: [
    magicLink({
      expiresIn: 60 * 5,
      sendMagicLink: async ({ email, url }) => {
        await deliverMagicLink(email, url);
      },
    }),
  ],
});