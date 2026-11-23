import { beforeEach, describe, expect, it } from 'vitest';

import type { LogEntry } from '../logging/log-entry';
import { createSilentLogger } from '../testing/create-silent-logger';
import { IncomingLinks } from './incoming-links';

describe('IncomingLinks', (): void => {
  let entries: Array<LogEntry>;
  let links: IncomingLinks;
  let opened: Array<string>;

  beforeEach((): void => {
    entries = [];
    links = new IncomingLinks(createSilentLogger(entries));
    opened = [];
    links.handle(['http:', 'https:'], (url: string): void => {
      opened.push(url);
    });
  });

  it('holds links that arrive while Orbit starts, then hands them on', (): void => {
    links.receive('https://a.example/');
    expect(opened).toEqual([]);
    links.ready();
    links.receive('http://b.example/');
    expect(opened).toEqual(['https://a.example/', 'http://b.example/']);
  });

  it('takes links from a second launch’s command line, never its switches', (): void => {
    links.ready();
    expect(
      links.receiveArguments(['/Applications/Orbit.app/Contents/MacOS/Orbit', '--flag', 'https://c.example/']),
    ).toBe(1);
    expect(opened).toEqual(['https://c.example/']);
    expect(links.receiveArguments(['Orbit', '--no-sandbox'])).toBe(0);
  });

  it('gives each scheme one part only', (): void => {
    expect((): void => {
      links.handle(['HTTPS:'], (): void => undefined);
    }).toThrow();
  });

  describe('against odd links from outside', (): void => {
    it('refuses and logs a link no part takes', (): void => {
      links.ready();
      for (const url of [
        'file:///etc/passwd',
        'javascript:alert(1)',
        'data:text/html,hi',
        'not a link',
        'mailto:a@b.example',
      ]) {
        links.receive(url);
      }
      expect(opened).toEqual([]);
      expect(entries.filter((entry: LogEntry): boolean => entry.message.startsWith('Refused a link'))).toHaveLength(5);
    });

    it('refuses a link longer than any real one', (): void => {
      links.ready();
      links.receive(`https://a.example/${'x'.repeat(9000)}`);
      expect(opened).toEqual([]);
    });

    it('keeps no more than a handful waiting while Orbit starts', (): void => {
      for (let index: number = 0; index < 100; index++) {
        links.receive(`https://a.example/${String(index)}`);
      }
      links.ready();
      expect(opened).toHaveLength(20);
    });

    it('survives a part that fails on a link', (): void => {
      const failing: IncomingLinks = new IncomingLinks(createSilentLogger());
      failing.handle(['https:'], (): void => {
        throw new Error('broken');
      });
      failing.ready();
      expect((): void => {
        failing.receive('https://a.example/');
      }).not.toThrow();
    });
  });
});
