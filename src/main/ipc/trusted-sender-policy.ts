import type { IpcInvocation } from './ipc-invocation';

/**
 * Decides whether a request comes from one of Orbit's own windows. Only the top frame of a page
 * served from a trusted origin may speak for it; a frame embedded in it is someone else's content.
 */
export class TrustedSenderPolicy {
  private readonly origins: ReadonlySet<string>;

  public constructor(origins: ReadonlyArray<string>) {
    this.origins = new Set<string>(origins);
  }

  public isTrusted(invocation: IpcInvocation): boolean {
    if (!invocation.isTopFrame || invocation.senderUrl === undefined) {
      return false;
    }
    return this.origins.has(this.originOf(invocation.senderUrl));
  }

  private originOf(url: string): string {
    try {
      const parsed: URL = new URL(url);
      // Custom schemes report an opaque origin of "null", so build it from the parts instead.
      return `${parsed.protocol}//${parsed.host}`;
    } catch {
      return '';
    }
  }
}
