import type { DockPageBadge } from '@shared/dock/dock-page-badge';
import type { DockPageNotification } from '@shared/dock/dock-page-notification';
import { dockPageBadgeContract } from '@shared/ipc/contracts/dock-page-badge-contract';
import { dockPageNotificationContract } from '@shared/ipc/contracts/dock-page-notification-contract';
import type { PageMessageContract } from '@shared/ipc/page-message-contract';
import type { ZodSafeParseResult } from 'zod';

import type { AppLogger } from '../logging/app-logger';
import type { DockPageReports } from './dock-page-reports';
import type { PageMessage } from './page-message';
import type { PageMessagePort } from './page-message-port';

/**
 * Receives what docked apps' pages report: their notifications and app badges. A website can send
 * anything on these channels, so a message counts only when it comes from the top frame of one of
 * the dock's own pages and passes its contract, and it can only ever be shown or counted.
 */
export class DockPageMessages {
  public constructor(
    private readonly port: PageMessagePort,
    private readonly dock: DockPageReports,
    private readonly logger: AppLogger,
  ) {}

  public listen(): void {
    this.on(dockPageNotificationContract, (senderId: number, notification: DockPageNotification): void => {
      this.dock.notify(senderId, notification);
    });
    this.on(dockPageBadgeContract, (senderId: number, badge: DockPageBadge): void => {
      this.dock.setBadge(senderId, badge);
    });
  }

  private on<TPayload>(
    contract: PageMessageContract<TPayload>,
    handle: (senderId: number, payload: TPayload) => void,
  ): void {
    this.port.on(contract.channel, (message: PageMessage): void => {
      if (!message.isTopFrame || !this.dock.isDockPage(message.senderId)) {
        this.logger.warn('dock', `Ignored ${contract.channel} from a page that is not a docked app.`);
        return;
      }
      const payload: ZodSafeParseResult<TPayload> = contract.payload.safeParse(message.payload);
      if (!payload.success) {
        this.logger.warn('dock', `Ignored ${contract.channel}: ${payload.error.message}`);
        return;
      }
      handle(message.senderId, payload.data);
    });
  }
}
