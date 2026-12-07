import { afterEach, describe, expect, it, vi } from 'vitest';
import { deliverMagicLink } from './magic-link-policy';

vi.mock('./email', () => ({
  sendMagicLinkEmail: vi.fn(async () => undefined),
}));

import { sendMagicLinkEmail } from './email';

describe('deliverMagicLink', () => {
  afterEach(() => {
    vi.mocked(sendMagicLinkEmail).mockClear();
  });

  it('sends for the allowed address only', async () => {
    process.env.ALLOWED_EMAIL = 'owner@example.com';
    await expect(deliverMagicLink(' Owner@Example.com ', 'https://app.test/link')).resolves.toBe(
      'sent',
    );
    expect(sendMagicLinkEmail).toHaveBeenCalledOnce();

    await expect(
      deliverMagicLink('stranger@example.com', 'https://app.test/link2'),
    ).resolves.toBe('suppressed');
    expect(sendMagicLinkEmail).toHaveBeenCalledOnce();
  });
});