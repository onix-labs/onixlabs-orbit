import { describe, expect, it } from 'vitest';

import { summariseInput } from './summarise-input';

describe('summariseInput', (): void => {
  it('hides values under secret-looking names and secret-shaped text', (): void => {
    const summary: string = summariseInput({
      to: 'sam@example.com',
      password: 'hunter22',
      note: 'my key is sk-abcdefghijklmnopqrstuvwx',
    });
    expect(summary).toContain('sam@example.com');
    expect(summary).not.toContain('hunter22');
    expect(summary).not.toContain('sk-abcdefghijklmnopqrstuvwx');
  });

  it('shortens long input', (): void => {
    expect(summariseInput({ body: 'x'.repeat(2000) }).length).toBeLessThanOrEqual(500);
  });
});
