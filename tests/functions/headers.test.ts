// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** The Content-Security-Policy in public/_headers, as directive -> sources. */
function csp(): Map<string, string[]> {
  const file = readFileSync(
    new URL('../../public/_headers', import.meta.url),
    'utf8',
  );
  const line = file
    .split('\n')
    .find((l) => l.trim().startsWith('Content-Security-Policy:'));
  if (!line) throw new Error('no Content-Security-Policy in public/_headers');
  const value = line.split(':').slice(1).join(':');
  return new Map(
    value
      .split(';')
      .map((d) => d.trim().split(/\s+/))
      .filter((parts) => parts[0])
      .map(([name, ...sources]) => [name ?? '', sources]),
  );
}

describe('Content-Security-Policy (public/_headers)', () => {
  it('only allows our own scripts plus Google sign-in and Turnstile', () => {
    expect(csp().get('script-src')).toEqual([
      "'self'",
      'https://accounts.google.com/gsi/client',
      'https://challenges.cloudflare.com',
    ]);
  });

  it('never allows inline or eval scripts', () => {
    const scripts = csp().get('script-src') ?? [];
    expect(scripts).not.toContain("'unsafe-inline'");
    expect(scripts).not.toContain("'unsafe-eval'");
  });

  it('locks down everything else', () => {
    const policy = csp();
    expect(policy.get('default-src')).toEqual(["'self'"]);
    expect(policy.get('object-src')).toEqual(["'none'"]);
    expect(policy.get('frame-ancestors')).toEqual(["'none'"]);
    expect(policy.get('base-uri')).toEqual(["'self'"]);
    expect(policy.get('form-action')).toEqual(["'self'"]);
    expect(policy.get('connect-src')).toEqual([
      "'self'",
      'https://accounts.google.com/gsi/',
    ]);
  });
});
