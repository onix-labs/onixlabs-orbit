import type { WebSessionEntry } from './web-session-entry';
import type { WebSessionListener } from './web-session-listener';

/**
 * Every session that shows web content: the browser's, each private window's and each docked app's.
 * Parts that create sessions register them here; parts that need every session (downloads) listen.
 */
export class WebSessions {
  private readonly entries: Array<WebSessionEntry> = [];
  private readonly listeners: Array<WebSessionListener> = [];

  public register(entry: WebSessionEntry): void {
    this.entries.push(entry);
    for (const listener of this.listeners) {
      listener(entry);
    }
  }

  public onRegistered(listener: WebSessionListener): void {
    this.listeners.push(listener);
    for (const entry of this.entries) {
      listener(entry);
    }
  }
}
