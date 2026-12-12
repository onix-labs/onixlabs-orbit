import { beforeEach, describe, expect, it } from 'vitest';

import type { LogEntry } from '../logging/log-entry';
import { createSilentLogger } from '../testing/create-silent-logger';
import { IncomingFiles } from './incoming-files';

describe('IncomingFiles', (): void => {
  let entries: Array<LogEntry>;
  let files: IncomingFiles;
  let opened: Array<string>;

  beforeEach((): void => {
    entries = [];
    files = new IncomingFiles(createSilentLogger(entries));
    opened = [];
    files.handle(['.html', '.htm'], (path: string): void => {
      opened.push(path);
    });
  });

  it('holds files that arrive while Orbit starts, then hands them on', (): void => {
    files.receive('/Users/me/Desktop/a.html');
    expect(opened).toEqual([]);
    files.ready();
    files.receive('/Users/me/Desktop/B.HTM');
    expect(opened).toEqual(['/Users/me/Desktop/a.html', '/Users/me/Desktop/B.HTM']);
  });

  it('takes the files from a launch’s command line, never its switches or Orbit itself', (): void => {
    files.ready();
    expect(
      files.receiveArguments([
        '.',
        '--no-sandbox',
        '/Applications/Orbit.app/Contents/Resources/app.asar',
        'https://example.com/a.html',
        'relative/page.html',
        '/Users/me/page.html',
      ]),
    ).toBe(1);
    expect(opened).toEqual(['/Users/me/page.html']);
  });

  it('keeps the first launch’s command line until the parts have said what they take', (): void => {
    const early: IncomingFiles = new IncomingFiles(createSilentLogger());
    expect(early.receiveArguments(['.', '--no-sandbox', '/Users/me/early.html'])).toBe(0);
    early.receive('/Users/me/dropped.htm');
    const taken: Array<string> = [];
    early.handle(['.html', '.htm'], (path: string): void => {
      taken.push(path);
    });
    early.ready();
    expect(taken).toEqual(['/Users/me/early.html', '/Users/me/dropped.htm']);
  });

  it('gives each kind of file one part only', (): void => {
    expect((): void => {
      files.handle(['.HTML'], (): void => undefined);
    }).toThrow();
  });

  describe('against odd files from outside', (): void => {
    it('refuses and logs a file no part takes, or a path that is not a whole one', (): void => {
      files.ready();
      for (const path of [
        '/etc/passwd',
        '/Users/me/setup.command',
        '/Users/me/page.html.app',
        'page.html',
        '../../../etc/passwd.html',
        'file:///etc/passwd.html',
        '',
      ]) {
        files.receive(path);
      }
      expect(opened).toEqual([]);
      expect(entries.filter((entry: LogEntry): boolean => entry.message.startsWith('Refused a file'))).toHaveLength(7);
    });

    it('refuses a path with a NUL or another control character in it', (): void => {
      files.ready();
      files.receive('/etc/passwd\u0000.html');
      files.receive('/Users/me/a\nb.html');
      expect(opened).toEqual([]);
    });

    it('refuses a path longer than any real one', (): void => {
      files.ready();
      files.receive(`/Users/me/${'x'.repeat(5000)}.html`);
      expect(opened).toEqual([]);
    });

    it('keeps no more than a handful waiting while Orbit starts', (): void => {
      for (let index: number = 0; index < 100; index++) {
        files.receive(`/Users/me/${String(index)}.html`);
      }
      files.ready();
      expect(opened).toHaveLength(20);
    });

    it('survives a part that fails on a file', (): void => {
      const failing: IncomingFiles = new IncomingFiles(createSilentLogger());
      failing.handle(['.html'], (): void => {
        throw new Error('broken');
      });
      failing.ready();
      expect((): void => {
        failing.receive('/Users/me/a.html');
      }).not.toThrow();
    });
  });
});
