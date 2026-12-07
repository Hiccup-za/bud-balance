export type CapturedMagicLink = {
  email: string;
  url: string;
  at: number;
};

const links: CapturedMagicLink[] = [];

export function isTestEmailSenderEnabled(): boolean {
  return process.env.ENABLE_TEST_EMAIL_SENDER === '1';
}

export function assertTestEmailSenderDisabledInProduction(): void {
  if (process.env.VERCEL_ENV === 'production' && isTestEmailSenderEnabled()) {
    throw new Error('ENABLE_TEST_EMAIL_SENDER must not be set in production');
  }
}

export function captureTestMagicLink(email: string, url: string): void {
  links.push({ email, url, at: Date.now() });
}

export function getLastTestMagicLink(): CapturedMagicLink | null {
  return links.at(-1) ?? null;
}

export function clearTestMagicLinks(): void {
  links.length = 0;
}