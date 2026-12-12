import { describe, expect, it } from 'vitest';

import { enmlToMarkdown } from './enml-to-markdown';

const hash: string = '0123456789abcdef0123456789abcdef';

describe('enmlToMarkdown', (): void => {
  it('turns checkboxes into tasks, in lists and on their own', (): void => {
    const enml: string = `<?xml version="1.0"?><!DOCTYPE en-note SYSTEM "http://xml.evernote.com/pub/enml2.dtd">
      <en-note><div><en-todo checked="true"/>Milk</div><div><en-todo checked="false"/>Bread</div>
      <ul><li><en-todo/>Eggs</li></ul></en-note>`;
    expect(enmlToMarkdown(enml, (): string => '')).toBe('- [x] Milk\n- [ ] Bread\n- [ ] Eggs\n');
  });

  it('puts attached files where they were', (): void => {
    const enml: string = `<en-note><p>Before</p><en-media type="image/png" hash="${hash.toUpperCase()}"/><p>After</p></en-note>`;
    expect(enmlToMarkdown(enml, (found: string): string => `![dot](attachment:${found})`)).toBe(
      `Before\n\n![dot](attachment:${hash})\n\nAfter\n`,
    );
  });

  it('leaves encrypted text out, saying so', (): void => {
    const enml: string = '<en-note><en-crypt cipher="AES" length="128">c2VjcmV0</en-crypt></en-note>';
    expect(enmlToMarkdown(enml, (): string => '')).toContain('Encrypted text left out');
    expect(enmlToMarkdown(enml, (): string => '')).not.toContain('c2VjcmV0');
  });
});
