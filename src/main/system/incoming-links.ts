import type { AppLogger } from '../logging/app-logger';
import type { IncomingLinkHandler } from './incoming-link-handler';

/** Longer than any real link; a longer one is refused rather than cut. */
export const maximumIncomingLinkLength: number = 8192;
/** Links kept while Orbit starts; more than a person clicks in that time. */
const mostWaiting: number = 20;

/**
 * The links other apps hand Orbit (a web link clicked in another app with Orbit as the default
 * browser, a `mailto:` link with Orbit as the mail app), however they arrive: macOS's `open-url`,
 * or the command line of a second launch. Each part takes the schemes it handles (`handle`); a link
 * no part takes, a link that isn't one, or one too long is refused and logged. Links that arrive
 * while Orbit starts wait until it is `ready`, so they open in the window it opens.
 *
 * Everything from outside is untrusted: a part still checks each link it is given.
 */
export class IncomingLinks {
  private readonly handlers: Map<string, IncomingLinkHandler> = new Map<string, IncomingLinkHandler>();
  private readonly waiting: Array<string> = [];
  private isReady: boolean = false;

  public constructor(private readonly logger: AppLogger) {}

  /**
   * Takes the links for some schemes.
   * @param schemes The schemes, such as `https:` or `mailto:`.
   * @param handler Receives each link.
   */
  public handle(schemes: ReadonlyArray<string>, handler: IncomingLinkHandler): void {
    for (const scheme of schemes) {
      const key: string = scheme.toLowerCase();
      if (this.handlers.has(key)) {
        throw new Error(`Links for ${key} are already handled.`);
      }
      this.handlers.set(key, handler);
    }
  }

  /** Orbit has started and opened its window: links go to their parts from now on. */
  public ready(): void {
    this.isReady = true;
    for (const url of this.waiting.splice(0)) {
      this.dispatch(url);
    }
  }

  /**
   * A link arrived from outside.
   * @param url The link.
   */
  public receive(url: string): void {
    if (!this.isReady) {
      if (this.waiting.length < mostWaiting) {
        this.waiting.push(url);
      }
      return;
    }
    this.dispatch(url);
  }

  /**
   * Takes the links from a launch's command line: the arguments that are absolute links (never
   * switches, which start with `-`).
   * @param argv The command line.
   * @returns Returns how many links were found.
   */
  public receiveArguments(argv: ReadonlyArray<string>): number {
    const links: ReadonlyArray<string> = argv.filter(
      (argument: string): boolean => !argument.startsWith('-') && /^[a-z][a-z0-9+.-]*:/i.test(argument),
    );
    for (const link of links) {
      this.receive(link);
    }
    return links.length;
  }

  private dispatch(url: string): void {
    const handler: IncomingLinkHandler | undefined = this.handlerFor(url);
    if (handler === undefined) {
      this.logger.warn('app', `Refused a link from outside Orbit: ${url.slice(0, 200)}`);
      return;
    }
    try {
      handler(url);
    } catch (error: unknown) {
      this.logger.warn('app', 'Could not open a link from outside Orbit.', error);
    }
  }

  private handlerFor(url: string): IncomingLinkHandler | undefined {
    if (url.length > maximumIncomingLinkLength) {
      return undefined;
    }
    try {
      return this.handlers.get(new URL(url).protocol);
    } catch {
      return undefined;
    }
  }
}
