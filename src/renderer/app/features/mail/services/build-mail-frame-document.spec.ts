import { describe, expect, it } from 'vitest';

import { buildMailFrameDocument } from './build-mail-frame-document';

describe('buildMailFrameDocument', (): void => {
  it('locks the frame down with its own policy', (): void => {
    const document: string = buildMailFrameDocument({ body: '<p>Hi</p>', styles: '', blockedImages: 0 }, false);
    expect(document).toContain("default-src 'none'; img-src data:;");
    expect(document).toContain('<meta name="referrer" content="no-referrer">');
    expect(document).toContain('<body><p>Hi</p></body>');
  });

  it('lets HTTPS pictures load once allowed', (): void => {
    expect(buildMailFrameDocument({ body: '', styles: '', blockedImages: 0 }, true)).toContain('img-src data: https:;');
  });

  it('keeps the sender’s styles inside their element', (): void => {
    const document: string = buildMailFrameDocument(
      { body: '', styles: 'p{}</style><script>x()</script>', blockedImages: 0 },
      false,
    );
    expect(document).not.toContain('</style><script>');
  });
});
