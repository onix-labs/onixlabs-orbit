import { type ElectronRequestType, FiltersEngine, Request } from '@ghostery/adblocker';

import { hostOf } from '../host-of';
import { isWebUrl } from '../is-web-url';
import type { BlockedRequest } from './blocked-request';

const electronTypes: ReadonlySet<string> = new Set<ElectronRequestType>([
  'subFrame',
  'stylesheet',
  'script',
  'image',
  'font',
  'object',
  'xhr',
  'ping',
  'cspReport',
  'media',
  'webSocket',
  'other',
]);

function isElectronType(type: string): type is ElectronRequestType {
  return electronTypes.has(type);
}

/**
 * Blocks the requests the filter lists name (ads and trackers), matched by Ghostery's engine
 * (MPL-2.0) on network rules only. The page the user went to always loads; only what it asks for
 * may be blocked, and nothing at all on a site the user turned blocking off for.
 */
export class ContentBlocker {
  private engine: FiltersEngine | undefined = undefined;

  /**
   * @param isAllowedSite Whether the user turned blocking off for a site (by host).
   */
  public constructor(private readonly isAllowedSite: (host: string) => boolean) {}

  /** Whether lists are loaded. Until then nothing is blocked. */
  public get isReady(): boolean {
    return this.engine !== undefined;
  }

  /**
   * Blocks with this engine from now on, in place of any before.
   * @param serialized The engine, as built from the lists (on its own thread) and serialised.
   */
  public load(serialized: Uint8Array): void {
    this.engine = FiltersEngine.deserialize(serialized);
  }

  /**
   * Whether to block a request.
   * @param request The request.
   */
  public shouldBlock(request: BlockedRequest): boolean {
    const engine: FiltersEngine | undefined = this.engine;
    const pageHost: string | undefined = hostOf(request.pageUrl);
    if (
      engine === undefined ||
      pageHost === undefined ||
      !isWebUrl(request.url) ||
      !isElectronType(request.resourceType) ||
      this.isAllowedSite(pageHost)
    ) {
      return false;
    }
    const { match, exception } = engine.match(
      Request.fromRawDetails({ url: request.url, sourceUrl: request.pageUrl, type: request.resourceType }),
    );
    return match && exception === undefined;
  }
}
