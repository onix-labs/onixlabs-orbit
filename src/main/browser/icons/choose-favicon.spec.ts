import { describe, expect, it } from 'vitest';

import { chooseFavicon } from './choose-favicon';

describe('chooseFavicon', (): void => {
  it('shows an https icon', (): void => {
    expect(chooseFavicon(['https://a.example/icon.png'])).toBe('https://a.example/icon.png');
  });

  it('shows a picture embedded in the page', (): void => {
    expect(chooseFavicon(['data:image/png;base64,iVBORw0KGgo='])).toBe('data:image/png;base64,iVBORw0KGgo=');
    expect(chooseFavicon(['data:image/svg+xml,%3Csvg%3E%3C/svg%3E'])).toBe('data:image/svg+xml,%3Csvg%3E%3C/svg%3E');
  });

  it('refuses a plain http icon, and takes the next one the page lists', (): void => {
    expect(chooseFavicon(['http://a.example/icon.png'])).toBeUndefined();
    expect(chooseFavicon(['http://a.example/icon.png', 'https://a.example/icon.png'])).toBe(
      'https://a.example/icon.png',
    );
  });

  it('refuses an embedded picture too large to be an icon', (): void => {
    expect(chooseFavicon([`data:image/png;base64,${'A'.repeat(400_000)}`])).toBeUndefined();
  });

  it('refuses embedded content that is not a picture', (): void => {
    expect(chooseFavicon(['data:text/html,<script>alert(1)</script>'])).toBeUndefined();
    expect(chooseFavicon(['javascript:alert(1)', 'file:///etc/passwd', 'orbit://new-tab'])).toBeUndefined();
  });
});
