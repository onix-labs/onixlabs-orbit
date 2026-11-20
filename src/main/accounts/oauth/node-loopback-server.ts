import type { LoopbackHost } from './loopback-host';
import type { LoopbackRedirect } from './loopback-redirect';
import { LoopbackServer } from './loopback-server';
import { NodeLoopbackRedirect } from './node-loopback-redirect';

/**
 * {@link LoopbackServer} over Node's HTTP server.
 */
export class NodeLoopbackServer extends LoopbackServer {
  public async open(host: LoopbackHost): Promise<LoopbackRedirect> {
    const redirect: NodeLoopbackRedirect = new NodeLoopbackRedirect(host);
    await redirect.listen();
    return redirect;
  }
}
