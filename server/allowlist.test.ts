import { describe, expect, it } from 'vitest';
import { isEmailAllowed, normalizeEmail } from './allowlist';

describe('normalizeEmail', () => {
  it('lowercases and trims', () => {
    expect(normalizeEmail('  Chris@Example.COM ')).toBe('chris@example.com');
  });
});

describe('isEmailAllowed', () => {
  const allowed = 'owner@example.com';

  it('accepts the configured address', () => {
    expect(isEmailAllowed('owner@example.com', allowed)).toBe(true);
    expect(isEmailAllowed(' Owner@Example.com ', allowed)).toBe(true);
  });

  it('rejects other addresses', () => {
    expect(isEmailAllowed('other@example.com', allowed)).toBe(false);
    expect(isEmailAllowed('', allowed)).toBe(false);
  });

  it('rejects everyone when allowlist is empty', () => {
    expect(isEmailAllowed('owner@example.com', '')).toBe(false);
  });
});