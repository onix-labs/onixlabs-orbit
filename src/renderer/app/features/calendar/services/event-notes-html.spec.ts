import { describe, expect, it } from 'vitest';

import { EventNotesHtml } from './event-notes-html';

describe('EventNotesHtml', (): void => {
  const notes: EventNotesHtml = new EventNotesHtml();

  it('keeps formatting and web and email links', (): void => {
    const safe: string = notes.sanitize(
      '<p><b>Agenda</b> <a href="https://example.com/plan" target="_blank" class="x">plan</a> <a href="mailto:sam@example.com">Sam</a></p><ul><li>One</li></ul>',
    );
    expect(safe).toBe(
      '<p><b>Agenda</b> <a href="https://example.com/plan">plan</a> <a href="mailto:sam@example.com">Sam</a></p><ul><li>One</li></ul>',
    );
  });

  it('drops scripts, handlers, javascript: links, frames, forms, styles and remote pictures received', (): void => {
    const safe: string = notes.sanitize(
      [
        '<script>alert(1)</script>',
        '<p onclick="alert(2)" style="color:red">Hi</p>',
        '<a href="javascript:alert(3)">click</a>',
        '<a href="file:///etc/passwd">file</a>',
        '<iframe src="https://evil.example"></iframe>',
        '<img src="https://tracker.example/p.gif" onerror="alert(4)">',
        '<svg><script>alert(5)</script></svg>',
        '<form action="https://evil.example"><input name="password"></form>',
        '<style>body{display:none}</style>',
        '<div background="https://tracker.example/bg.png">Body</div>',
      ].join(''),
    );
    expect(safe).not.toMatch(/script|alert|onclick|onerror|javascript|iframe|img|svg|form|input|style|tracker|file:/i);
    expect(safe).toContain('<p>Hi</p>');
    expect(safe).toContain('click');
    expect(safe).toContain('Body');
  });

  it('turns plain notes into paragraphs, escaping what looks like markup', (): void => {
    expect(notes.fromText('Bring <b>the form</b>\n\nThanks')).toBe(
      '<p>Bring &lt;b&gt;the form&lt;/b&gt;</p><p><br></p><p>Thanks</p>',
    );
  });
});
