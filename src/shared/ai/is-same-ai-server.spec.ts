import { describe, expect, it } from 'vitest';

import { isSameAiServer } from './is-same-ai-server';

describe('isSameAiServer', (): void => {
  it('matches addresses on the same server whatever their paths', (): void => {
    expect(isSameAiServer('https://api.openai.com/v1', 'https://api.openai.com')).toBe(true);
  });

  it('tells apart other hosts, ports and schemes', (): void => {
    expect(isSameAiServer('https://api.openai.com', 'https://api.openai.com.attacker.example')).toBe(false);
    expect(isSameAiServer('http://localhost:11434', 'http://localhost:8080')).toBe(false);
    expect(isSameAiServer('http://localhost:11434', 'https://localhost:11434')).toBe(false);
  });

  it('treats an address that does not parse as another server', (): void => {
    expect(isSameAiServer('https://api.openai.com', 'not an address')).toBe(false);
  });
});
