import type { PopupHost } from './popup-host';

/**
 * Every window's pop-up host, so a message from a pop-up window reaches the host that owns it.
 */
export class PopupHosts {
  private readonly hosts: Set<PopupHost> = new Set<PopupHost>();

  public add(host: PopupHost): void {
    this.hosts.add(host);
  }

  public remove(host: PopupHost): void {
    this.hosts.delete(host);
  }

  /**
   * Finds the host whose pop-up window a message came from.
   * @param contentsId The id of the sending page.
   * @returns Returns the host, or `undefined` when the sender is not a pop-up window.
   */
  public hostFor(contentsId: number): PopupHost | undefined {
    for (const host of this.hosts) {
      if (host.owns(contentsId)) {
        return host;
      }
    }
    return undefined;
  }

  public isPopup(contentsId: number): boolean {
    return this.hostFor(contentsId) !== undefined;
  }
}
