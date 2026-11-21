import { describe, expect, it } from 'vitest';

import { toIconDataUrl } from './to-icon-data-url';

describe('toIconDataUrl', (): void => {
  it('keeps an image as a data address', (): void => {
    expect(toIconDataUrl('image/png; charset=binary', new Uint8Array([1, 2, 3]))).toBe('data:image/png;base64,AQID');
  });

  it('refuses something that is not an image', (): void => {
    expect(toIconDataUrl('text/html', new Uint8Array([1, 2, 3]))).toBeUndefined();
    expect(toIconDataUrl(null, new Uint8Array([1, 2, 3]))).toBeUndefined();
  });

  it('refuses an empty or oversized image', (): void => {
    expect(toIconDataUrl('image/png', new Uint8Array())).toBeUndefined();
    expect(toIconDataUrl('image/png', new Uint8Array(300 * 1024))).toBeUndefined();
  });
});
