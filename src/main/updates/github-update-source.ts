import { readBoundedBody } from '../net/read-bounded-body';
import type { FetchFunction } from './fetch-function';
import type { UpdateFeed } from './update-feed';
import type { UpdateFeedEntry } from './update-feed-entry';
import { updateFeedSchema } from './update-feed-schema';
import type { UpdateRelease } from './update-release';
import { UpdateSource } from './update-source';

const releases: string = 'https://github.com/onix-labs/onixlabs-orbit/releases';
const feedName: string = 'update-mac.json';
const timeout: number = 30_000;
const maximumBytes: number = 64 * 1024;
const maximumRedirects: number = 5;

/**
 * {@link UpdateSource} over the feed published with each GitHub release. `latest` is GitHub's own
 * pointer to the newest finished release. Nothing about the user or this computer is sent, only GitHub's
 * own addresses are followed, and what comes back must name one version and Orbit's own download of it.
 * The updater is then given that version's feed, not `latest`, so a release published in between
 * can't slip past these checks.
 */
export class GitHubUpdateSource extends UpdateSource {
  public constructor(
    private readonly fetch: FetchFunction = async (url: string, options: RequestInit) => fetch(url, options),
  ) {
    super();
  }

  public async newest(): Promise<UpdateRelease | undefined> {
    const text: string | undefined = await this.read(`${releases}/latest/download/${feedName}`);
    if (text === undefined) {
      return undefined;
    }
    const json: unknown = JSON.parse(text);
    const feed: UpdateFeed = updateFeedSchema.parse(json);
    const version: string = feed.currentRelease;
    const folder: string = `${releases}/download/v${version}/`;
    const isOurs: boolean = feed.releases.every(
      (entry: UpdateFeedEntry): boolean =>
        entry.version === version &&
        entry.updateTo.version === version &&
        entry.updateTo.url.startsWith(folder) &&
        /^[\w.-]+\.zip$/.test(entry.updateTo.url.slice(folder.length)),
    );
    if (!isOurs) {
      throw new Error('The update feed points somewhere other than Orbit’s own release.');
    }
    return { version, feedUrl: `${folder}${feedName}` };
  }

  // GitHub answers with redirects: to the release's own address, then to where it keeps files.
  private async read(address: string): Promise<string | undefined> {
    const signal: AbortSignal = AbortSignal.timeout(timeout);
    let url: URL = new URL(address);
    for (let hop: number = 0; hop <= maximumRedirects; hop += 1) {
      const response: Response = await this.fetch(url.href, {
        redirect: 'manual',
        signal,
        credentials: 'omit',
      });
      const location: string | null = response.headers.get('location');
      if (response.status >= 300 && response.status < 400 && location !== null) {
        await response.body?.cancel();
        url = new URL(location, url);
        if (!this.isGitHub(url)) {
          throw new Error(`The update feed was sent on to ${url.host}, which Orbit does not use.`);
        }
        continue;
      }
      if (response.status === 404) {
        await response.body?.cancel();
        return undefined;
      }
      if (response.status !== 200) {
        await response.body?.cancel();
        throw new Error(`GitHub answered ${String(response.status)} for the update feed.`);
      }
      const body: Uint8Array | undefined = await readBoundedBody(response, maximumBytes);
      if (body === undefined) {
        throw new Error('The update feed is larger than Orbit accepts.');
      }
      return new TextDecoder().decode(body);
    }
    throw new Error('The update feed was sent on too many times.');
  }

  private isGitHub(url: URL): boolean {
    return (
      url.protocol === 'https:' &&
      url.port === '' &&
      (url.hostname === 'github.com' || url.hostname.endsWith('.githubusercontent.com'))
    );
  }
}
