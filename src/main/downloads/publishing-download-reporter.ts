import type { DownloadEntry } from '@shared/downloads/download-entry';
import type { DownloadList } from '@shared/downloads/download-list';
import { downloadDangerDetectedContract } from '@shared/ipc/contracts/download-danger-detected-contract';
import { downloadEntryChangedContract } from '@shared/ipc/contracts/download-entry-changed-contract';
import { downloadListChangedContract } from '@shared/ipc/contracts/download-list-changed-contract';

import type { EventPublisher } from '../ipc/event-publisher';
import { DownloadReporter } from './download-reporter';

/**
 * {@link DownloadReporter} that sends contract-checked events to Orbit's windows.
 */
export class PublishingDownloadReporter extends DownloadReporter {
  public constructor(private readonly events: EventPublisher) {
    super();
  }

  public changed(entry: DownloadEntry): void {
    this.events.publish(downloadEntryChangedContract, entry);
  }

  public listChanged(list: DownloadList): void {
    this.events.publish(downloadListChangedContract, list);
  }

  public dangerDetected(entry: DownloadEntry, windowId: number): void {
    this.events.publishTo(downloadDangerDetectedContract, windowId, entry);
  }
}
