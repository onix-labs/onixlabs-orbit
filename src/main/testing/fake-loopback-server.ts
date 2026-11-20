import type { LoopbackHost } from '../accounts/oauth/loopback-host';
import { LoopbackRedirect } from '../accounts/oauth/loopback-redirect';
import { LoopbackServer } from '../accounts/oauth/loopback-server';
import type { FakeBrowser } from './fake-browser';

class FakeRedirect extends LoopbackRedirect {
  public closed: boolean = false;

  public constructor(
    public readonly redirectUri: string,
    private readonly browser: FakeBrowser,
  ) {
    super();
  }

  public async waitForCallback(_signal: AbortSignal): Promise<URLSearchParams> {
    return Promise.resolve(this.browser.callback());
  }

  public async close(): Promise<void> {
    this.closed = true;
    await Promise.resolve();
  }
}

/**
 * A {@link LoopbackServer} for tests, without sockets: the browser comes straight back.
 */
export class FakeLoopbackServer extends LoopbackServer {
  public readonly redirects: Array<FakeRedirect> = [];

  public constructor(private readonly browser: FakeBrowser) {
    super();
  }

  public async open(host: LoopbackHost): Promise<LoopbackRedirect> {
    const redirect: FakeRedirect = new FakeRedirect(`http://${host}:50123`, this.browser);
    this.redirects.push(redirect);
    return Promise.resolve(redirect);
  }
}
