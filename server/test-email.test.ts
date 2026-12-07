import { describe, expect, it } from 'vitest';
import { assertTestEmailSenderDisabledInProduction } from './test-email';

describe('test email sender guard', () => {
  it('refuses production with the test flag enabled', () => {
    const prevEnv = process.env.VERCEL_ENV;
    const prevFlag = process.env.ENABLE_TEST_EMAIL_SENDER;
    process.env.VERCEL_ENV = 'production';
    process.env.ENABLE_TEST_EMAIL_SENDER = '1';
    expect(() => assertTestEmailSenderDisabledInProduction()).toThrow(
      /must not be set in production/,
    );
    process.env.VERCEL_ENV = prevEnv;
    process.env.ENABLE_TEST_EMAIL_SENDER = prevFlag;
  });
});