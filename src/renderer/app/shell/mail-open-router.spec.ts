import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { mailMessageIdSchema } from '@shared/mail/mail-message-id-schema';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { OrbitBridge } from '../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../core/platform/preview-orbit-bridge';
import { MailOpenRouter } from './mail-open-router';

describe('MailOpenRouter', (): void => {
  let bridge: PreviewOrbitBridge;
  let navigate: ReturnType<typeof vi.fn>;

  beforeEach((): void => {
    bridge = new PreviewOrbitBridge();
    navigate = vi.fn().mockResolvedValue(true);
    TestBed.configureTestingModule({
      providers: [
        { provide: OrbitBridge, useValue: bridge },
        { provide: Router, useValue: { navigate } },
      ],
    });
  });

  it('goes to Mail with the message a notification was for', (): void => {
    TestBed.inject(MailOpenRouter).start();

    bridge.mail.requestOpen({ accountId: pretendAccount.id, messageId: mailMessageIdSchema.parse('m1') });

    expect(navigate).toHaveBeenCalledWith(['/', 'mail'], {
      queryParams: { openAccount: pretendAccount.id, openMessage: 'm1' },
    });
  });
});
