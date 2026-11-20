import { describe, expect, it } from 'vitest';

import type { AttachmentId } from '../attachment-id';
import { NoteMarkdown } from './note-markdown';

const imageId: string = `${'b'.repeat(64)}.png`;

describe('NoteMarkdown', (): void => {
  const markdown: NoteMarkdown = new NoteMarkdown();
  const render: (body: string, allowHtml?: boolean) => string = (body: string, allowHtml: boolean = false): string =>
    markdown.toHtml(body, {
      allowHtml,
      resolveAttachment: (id: AttachmentId): string | undefined =>
        id === imageId ? 'data:image/png;base64,AAAA' : undefined,
    });

  it('renders wiki links for the window to open', (): void => {
    expect(render('See [[Project Plan|the plan]].')).toContain(
      '<a class="wiki-link" href="#" data-note-link="Project Plan">the plan</a>',
    );
  });

  it('numbers checklist boxes in order', (): void => {
    const html: string = render('- [ ] one\n- [x] two');
    expect(html).toContain('data-task-index="0"');
    expect(html).toContain('data-task-index="1" checked');
  });

  it('resolves attachments and refuses other image addresses', (): void => {
    expect(render(`![Chart](attachment:${imageId})`)).toContain('src="data:image/png;base64,AAAA"');
    expect(render('![Local](file:///etc/passwd)')).toContain('<span class="missing-image">Local</span>');
  });

  it('drops unsafe link addresses', (): void => {
    const html: string = render('[click](javascript:alert(1)) [ok](https://onixlabs.io)');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('<a href="https://onixlabs.io">ok</a>');
  });

  it('escapes HTML unless a sanitizer will run', (): void => {
    expect(render('<script>alert(1)</script>')).toContain('&lt;script&gt;');
    expect(render('<kbd>K</kbd>', true)).toContain('<kbd>K</kbd>');
  });
});
