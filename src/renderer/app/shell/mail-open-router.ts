import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import type { MessageRef } from '@shared/mail/message-ref';

import { AppPath } from '../app-path';
import { OrbitBridge } from '../core/platform/orbit-bridge';

/**
 * Goes to Mail with a message to open when the main process asks (the user clicked a new-mail
 * notification). Mail reads `openAccount` and `openMessage`, so the shell never reaches into it.
 */
@Injectable({ providedIn: 'root' })
export class MailOpenRouter {
  private isStarted: boolean = false;

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly router: Router,
  ) {}

  public start(): void {
    if (this.isStarted) {
      return;
    }
    this.isStarted = true;
    this.bridge.mail.onOpenRequested((ref: MessageRef): void => {
      void this.router.navigate(['/', AppPath.Mail], {
        queryParams: { openAccount: ref.accountId, openMessage: ref.messageId },
      });
    });
  }
}
