import { describe, expect, it } from 'vitest';

import { LocalFileAccess } from './local-file-access';

describe('LocalFileAccess', (): void => {
  it('loads nothing until the user opens a file', (): void => {
    expect(new LocalFileAccess().mayLoad('file:///Users/ada/page.html')).toBe(false);
  });

  it('loads the file opened and those beside and below it', (): void => {
    const access: LocalFileAccess = new LocalFileAccess();

    expect(access.grant('file:///Users/ada/Site/index.html')).toBe(true);

    expect(access.mayLoad('file:///Users/ada/Site/index.html')).toBe(true);
    expect(access.mayLoad('file:///Users/ada/Site/style.css')).toBe(true);
    expect(access.mayLoad('file:///Users/ada/Site/index_files/picture%20one.png')).toBe(true);
  });

  it('never loads anything above the folder, or a hidden file or folder in it', (): void => {
    const access: LocalFileAccess = new LocalFileAccess();
    access.grant('file:///Users/ada/Site/index.html');

    expect(access.mayLoad('file:///Users/ada/secrets.txt')).toBe(false);
    expect(access.mayLoad('file:///Users/ada/Site/../secrets.txt')).toBe(false);
    expect(access.mayLoad('file:///Users/ada/Site/%2E%2E/secrets.txt')).toBe(false);
    expect(access.mayLoad('file:///Users/ada/Site/.env')).toBe(false);
    expect(access.mayLoad('file:///Users/ada/Site/.git/config')).toBe(false);
    expect(access.mayLoad('file:///etc/passwd')).toBe(false);
  });

  it('refuses addresses that aren’t files on this computer', (): void => {
    const access: LocalFileAccess = new LocalFileAccess();

    expect(access.grant('https://example.com/page.html')).toBe(false);
    expect(access.grant('file://server/share/page.html')).toBe(false);
    expect(access.grant('not a url')).toBe(false);
    expect(access.mayLoad('https://example.com/page.html')).toBe(false);
  });
});
