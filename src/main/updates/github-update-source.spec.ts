import { describe, expect, it } from 'vitest';

import { GitHubUpdateSource } from './github-update-source';
import type { UpdateRelease } from './update-release';

const releases: string = 'https://github.com/onix-labs/onixlabs-orbit/releases';
const latest: string = `${releases}/latest/download/update-mac.json`;
const zip: string = `${releases}/download/v0.2.0/orbit-0.2.0-mac-universal.zip`;

function feed(url: string = zip, version: string = '0.2.0', listed: string = version): string {
  return JSON.stringify({
    currentRelease: version,
    releases: [{ version: listed, updateTo: { version: listed, url } }],
  });
}

interface Rig {
  readonly source: GitHubUpdateSource;
  readonly asked: Array<string>;
  readonly options: Array<RequestInit>;
}

function rig(answers: Readonly<Record<string, () => Response>>): Rig {
  const asked: Array<string> = [];
  const options: Array<RequestInit> = [];
  const source: GitHubUpdateSource = new GitHubUpdateSource(
    async (url: string, given: RequestInit): Promise<Response> => {
      asked.push(url);
      options.push(given);
      return Promise.resolve(answers[url]?.() ?? new Response('', { status: 500 }));
    },
  );
  return { source, asked, options };
}

function redirect(location: string): () => Response {
  return (): Response => new Response(null, { status: 302, headers: { location } });
}

async function newestOf(body: string): Promise<UpdateRelease | undefined> {
  return rig({ [latest]: (): Response => new Response(body) }).source.newest();
}

describe('GitHubUpdateSource', (): void => {
  it('follows GitHub to the newest release, and answers with that version’s own feed', async (): Promise<void> => {
    const stored: string = 'https://release-assets.githubusercontent.com/file?signature=1';
    const { source, asked }: Rig = rig({
      [latest]: redirect(stored),
      [stored]: (): Response => new Response(feed()),
    });
    await expect(source.newest()).resolves.toEqual({
      version: '0.2.0',
      feedUrl: `${releases}/download/v0.2.0/update-mac.json`,
    });
    expect(asked).toEqual([latest, stored]);
  });

  it('sends nothing about the user or this Orbit', async (): Promise<void> => {
    const { source, options }: Rig = rig({ [latest]: (): Response => new Response(feed()) });
    await source.newest();
    expect(options[0]?.headers).toBeUndefined();
    expect(options[0]?.body).toBeUndefined();
    expect(options[0]?.credentials).toBe('omit');
  });

  it('finds nothing when nothing has been released', async (): Promise<void> => {
    const { source }: Rig = rig({ [latest]: (): Response => new Response('Not Found', { status: 404 }) });
    await expect(source.newest()).resolves.toBeUndefined();
  });

  it.each([
    ['another site', 'https://evil.example/orbit-0.2.0-mac-universal.zip'],
    ['another project', 'https://github.com/evil/orbit/releases/download/v0.2.0/orbit.zip'],
    ['another version', `${releases}/download/v0.1.0/orbit-0.1.0-mac-universal.zip`],
    ['a way out of the release', `${releases}/download/v0.2.0/../../../../../evil/x/releases/download/v1/orbit.zip`],
    ['a plain connection', zip.replace('https:', 'http:')],
    ['a disguised host', zip.replace('https://', 'https://github.com@evil.example/')],
    ['something other than a zip', `${releases}/download/v0.2.0/orbit.dmg`],
    ['a program', 'file:///Applications/Evil.zip'],
  ])('refuses a feed that points at %s', async (_what: string, url: string): Promise<void> => {
    await expect(newestOf(feed(url))).rejects.toThrow();
  });

  it.each([
    ['is not JSON', '<html></html>'],
    ['lists no version', JSON.stringify({ currentRelease: '0.2.0', releases: [] })],
    ['lists a different version', feed(zip, '0.2.0', '0.3.0')],
    ['names a test version', feed(zip, '0.2.0-beta.1')],
    ['names a path as its version', feed(zip, '../../evil')],
    ['is far too large', `${feed()}${' '.repeat(70 * 1024)}`],
  ])('refuses a feed that %s', async (_what: string, body: string): Promise<void> => {
    await expect(newestOf(body)).rejects.toThrow();
  });

  it.each([
    'https://evil.example/feed',
    'http://github.com/feed',
    'https://github.com.evil.example/feed',
    'https://evilgithubusercontent.com/feed',
    'https://github.com:8443/feed',
  ])('does not follow GitHub to %s', async (location: string): Promise<void> => {
    const { source, asked }: Rig = rig({ [latest]: redirect(location) });
    await expect(source.newest()).rejects.toThrow('does not use');
    expect(asked).toEqual([latest]);
  });

  it('gives up on redirects that go round in circles', async (): Promise<void> => {
    const { source, asked }: Rig = rig({ [latest]: redirect(latest) });
    await expect(source.newest()).rejects.toThrow('too many times');
    expect(asked.length).toBeLessThan(10);
  });
});
