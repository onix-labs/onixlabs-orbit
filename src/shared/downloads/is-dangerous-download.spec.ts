import { describe, expect, it } from 'vitest';

import { isDangerousDownload } from './is-dangerous-download';

describe('isDangerousDownload', (): void => {
  it('warns about executables, scripts and disk images from the internet', (): void => {
    for (const name of ['setup.exe', 'Installer.PKG', 'tool.dmg', 'run.sh', 'macro.vbs', 'app.jar']) {
      expect(isDangerousDownload(name, '', 'https://example.com/file')).toBe(true);
    }
  });

  it('warns by type when the name hides it', (): void => {
    expect(isDangerousDownload('download', 'application/x-msdownload', 'https://example.com/')).toBe(true);
    expect(isDangerousDownload('file.bin.txt', 'application/x-apple-diskimage; charset=binary', 'https://a.b/')).toBe(
      true,
    );
  });

  it('lets documents, pictures and archives through', (): void => {
    for (const name of ['report.pdf', 'photo.jpeg', 'notes.txt', 'archive.zip', 'no-extension']) {
      expect(isDangerousDownload(name, 'application/octet-stream', 'https://example.com/')).toBe(false);
    }
  });

  it('does not warn about files already on this computer', (): void => {
    expect(isDangerousDownload('setup.exe', '', 'file:///Users/me/setup.exe')).toBe(false);
  });
});
