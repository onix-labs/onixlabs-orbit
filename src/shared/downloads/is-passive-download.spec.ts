import { describe, expect, it } from 'vitest';

import { isPassiveDownload } from './is-passive-download';

describe('isPassiveDownload', (): void => {
  it('lets documents, pictures and media open by themselves', (): void => {
    expect(isPassiveDownload('report.PDF')).toBe(true);
    expect(isPassiveDownload('photo.heic')).toBe(true);
    expect(isPassiveDownload('song.mp3')).toBe(true);
  });

  it('holds back archives, links, web pages and anything else', (): void => {
    for (const name of ['a.zip', 'a.webloc', 'a.fileloc', 'a.html', 'a.svg', 'a.mobileconfig', 'a.docx', 'README']) {
      expect(isPassiveDownload(name)).toBe(false);
    }
  });
});
