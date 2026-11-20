import { describe, expect, it } from 'vitest';

import type { WebSessionEntry } from './web-session-entry';
import { WebSessionKind } from './web-session-kind';
import { WebSessions } from './web-sessions';

// Only compared by identity, never called.
class FakeSession {
  public constructor(public readonly partition: string) {}
}

describe('WebSessions', (): void => {
  it('tells listeners of sessions registered before and after they listened, and of each one gone', (): void => {
    const sessions: WebSessions<FakeSession> = new WebSessions<FakeSession>();
    const browser: FakeSession = new FakeSession('persist:browser');
    const privateWindow: FakeSession = new FakeSession('orbit-private-1');
    sessions.register({ session: browser, kind: WebSessionKind.Browser, label: 'Browser' });
    const registered: Array<string> = [];
    const unregistered: Array<string> = [];
    sessions.onRegistered((entry: WebSessionEntry<FakeSession>): void => {
      registered.push(entry.label);
    });
    sessions.onUnregistered((entry: WebSessionEntry<FakeSession>): void => {
      unregistered.push(entry.label);
    });
    sessions.register({ session: privateWindow, kind: WebSessionKind.Private, label: 'Private window' });
    sessions.unregister(privateWindow);
    sessions.unregister(privateWindow);
    expect(registered).toEqual(['Browser', 'Private window']);
    expect(unregistered).toEqual(['Private window']);
  });
});
