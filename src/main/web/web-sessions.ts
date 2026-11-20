import type { Session } from 'electron';

import type { WebSessionEntry } from './web-session-entry';
import type { WebSessionListener } from './web-session-listener';

/**
 * Every session that shows web content: the browser's, each private window's and each docked app's.
 * Parts that create sessions register them here, and unregister them when they are gone (a private
 * window closed, a docked app removed); parts that need every session (downloads) listen to both.
 * Generic only so tests can use stand-in sessions.
 */
export class WebSessions<TSession = Session> {
  private readonly entries: Array<WebSessionEntry<TSession>> = [];
  private readonly listeners: Array<WebSessionListener<TSession>> = [];
  private readonly unregisteredListeners: Array<WebSessionListener<TSession>> = [];

  public register(entry: WebSessionEntry<TSession>): void {
    this.entries.push(entry);
    for (const listener of this.listeners) {
      listener(entry);
    }
  }

  /**
   * Says a session is no longer used. Does nothing for a session that was never registered.
   * @param session The session.
   */
  public unregister(session: TSession): void {
    const index: number = this.entries.findIndex(
      (entry: WebSessionEntry<TSession>): boolean => entry.session === session,
    );
    const entry: WebSessionEntry<TSession> | undefined = this.entries[index];
    if (entry === undefined) {
      return;
    }
    this.entries.splice(index, 1);
    for (const listener of this.unregisteredListeners) {
      listener(entry);
    }
  }

  public onRegistered(listener: WebSessionListener<TSession>): void {
    this.listeners.push(listener);
    for (const entry of this.entries) {
      listener(entry);
    }
  }

  /** Hears of each session unregistered from now on. */
  public onUnregistered(listener: WebSessionListener<TSession>): void {
    this.unregisteredListeners.push(listener);
  }
}
