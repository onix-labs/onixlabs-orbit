import { Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import type { MailChange } from '@shared/mail/mail-change';

import { OrbitBridge } from '../core/platform/orbit-bridge';

/**
 * Unread messages across every account's inbox, for the badge on Mail in the side strip. Follows
 * the main process's change events, so it is right whichever window changed the mail.
 */
@Injectable({ providedIn: 'root' })
export class UnreadMailCount {
  public readonly count: Signal<number>;
  private readonly current: WritableSignal<number> = signal<number>(0);
  private isStarted: boolean = false;

  public constructor(private readonly bridge: OrbitBridge) {
    this.count = this.current.asReadonly();
  }

  public async start(): Promise<void> {
    if (this.isStarted) {
      return;
    }
    this.isStarted = true;
    this.bridge.mail.onChanged((change: MailChange): void => {
      this.current.set(change.unreadCount);
    });
    try {
      this.current.set(await this.bridge.mail.getUnreadCount());
    } catch {
      // The badge is a nicety: if the count cannot be read now, the next change sets it.
    }
  }
}
