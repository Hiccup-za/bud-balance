import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const indexHtml = readFileSync(resolve(import.meta.dirname, '../index.html'), 'utf8');

describe('Databuddy pageview analytics in index.html', () => {
  it('includes the pageview-only databuddy script tag', () => {
    expect(indexHtml).toContain(
      'src="https://cdn.databuddy.cc/databuddy.js"',
    );
    expect(indexHtml).toContain(
      'data-client-id="59d6c390-ff96-419b-9f0e-974168e98860"',
    );
    expect(indexHtml).toContain('data-track-interactions="false"');
    expect(indexHtml).toContain(
      `data-mask-patterns='["/stashes/*","/history/*"]'`,
    );
  });

  it('does not include a session replay script', () => {
    expect(indexHtml).not.toMatch(/databuddy-replay/i);
    expect(indexHtml).not.toMatch(/replay\.js/i);
  });
});