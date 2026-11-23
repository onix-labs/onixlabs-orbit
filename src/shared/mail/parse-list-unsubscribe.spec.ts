import { describe, expect, it } from 'vitest';

import { parseListUnsubscribe } from './parse-list-unsubscribe';

describe('parseListUnsubscribe', (): void => {
  it('reads a page and an address, and one-click when the post header says so', (): void => {
    expect(
      parseListUnsubscribe(
        '<mailto:leave@news.example?subject=unsubscribe>, <https://news.example/u?id=1>',
        'List-Unsubscribe=One-Click',
      ),
    ).toEqual({
      mailto: 'mailto:leave@news.example?subject=unsubscribe',
      web: 'https://news.example/u?id=1',
      isOneClick: true,
    });
    expect(parseListUnsubscribe('<https://news.example/u>', '')).toEqual({
      web: 'https://news.example/u',
      isOneClick: false,
    });
  });

  it('ignores links pointing anywhere unexpected', (): void => {
    expect(parseListUnsubscribe('<javascript:alert(1)>', 'List-Unsubscribe=One-Click')).toBeUndefined();
    expect(parseListUnsubscribe('<http://news.example/u>', 'List-Unsubscribe=One-Click')).toBeUndefined();
    expect(parseListUnsubscribe('<file:///etc/passwd>', '')).toBeUndefined();
    expect(parseListUnsubscribe('<https://user:secret@news.example/u>', '')).toBeUndefined();
    expect(parseListUnsubscribe('<https://192.168.1.1/u>', 'List-Unsubscribe=One-Click')).toBeUndefined();
    expect(parseListUnsubscribe('<https://localhost:8080/u>', '')).toBeUndefined();
    expect(parseListUnsubscribe('<data:text/html,hi>', '')).toBeUndefined();
    expect(parseListUnsubscribe('https://news.example/no-brackets', '')).toBeUndefined();
  });

  it('is not one-click without a page', (): void => {
    expect(parseListUnsubscribe('<mailto:leave@news.example>', 'List-Unsubscribe=One-Click')).toEqual({
      mailto: 'mailto:leave@news.example',
      isOneClick: false,
    });
  });
});
