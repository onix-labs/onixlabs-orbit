import { ChangeDetectionStrategy, Component, computed, type Signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import { Icon } from '@pebble/components/icon/icon';
import { Popover } from '@pebble/components/popover/popover';
import { PopoverTrigger } from '@pebble/components/popover-trigger/popover-trigger';
import { Placement } from '@pebble/core/placement';
import type { DownloadCommand } from '@shared/downloads/download-command';
import type { DownloadEntry } from '@shared/downloads/download-entry';
import { isFinishedDownload } from '@shared/downloads/is-finished-download';

import { AppPath } from '../../../../app-path';
import { DownloadsStore } from '../../services/downloads-store';
import { DownloadRow } from '../download-row/download-row';

/** How many downloads the popover lists; the downloads page has the rest. */
const recentCount: number = 5;
/** The ring's radius in the 24-unit view box, and so its length. */
const ringRadius: number = 10;
const ringLength: number = 2 * Math.PI * ringRadius;

/**
 * The shell's downloads button: a ring that fills as downloads progress, and a popover of the
 * recent ones. Starts the downloads store, so every window mirrors the downloads and answers the
 * main process's questions about dangerous files.
 *
 * The popover is drawn inside Orbit's window, so it opens below the title strip, over Orbit's own
 * tab strip and address bar; web pages draw above Orbit's window and can still cover its lower part
 * until pages yield to over-page popups (the browser's feature 2.3).
 */
@Component({
  selector: 'app-downloads-button',
  imports: [Button, Icon, Popover, PopoverTrigger, DownloadRow, EmptyState, RouterLink],
  templateUrl: './downloads-button.html',
  styleUrl: './downloads-button.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DownloadsButton {
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  // From the sidebar, the list opens to the right of the button.
  protected readonly end: Placement = Placement.End;
  protected readonly downloadsPath: AppPath = AppPath.Downloads;
  protected readonly ringRadius: number = ringRadius;
  protected readonly ringLength: number = ringLength;

  protected readonly recent: Signal<ReadonlyArray<DownloadEntry>> = computed<ReadonlyArray<DownloadEntry>>(
    (): ReadonlyArray<DownloadEntry> => this.store.entries().slice(0, recentCount),
  );
  protected readonly activeCount: Signal<number> = computed<number>((): number => this.store.active().length);
  protected readonly hasFinished: Signal<boolean> = computed<boolean>((): boolean =>
    this.store.entries().some(isFinishedDownload),
  );
  /** How much of the ring is still empty; undefined when nothing with a known size is running. */
  protected readonly ringOffset: Signal<number | undefined> = computed<number | undefined>((): number | undefined => {
    const progress: number | undefined = this.store.progress();
    return progress === undefined ? undefined : ringLength * (1 - progress);
  });
  protected readonly label: Signal<string> = computed<string>((): string => {
    const count: number = this.activeCount();
    if (count === 0) {
      return 'Downloads';
    }
    const progress: number | undefined = this.store.progress();
    const percent: string = progress === undefined ? '' : `, ${String(Math.round(progress * 100))}%`;
    return `Downloads: ${String(count)} in progress${percent}`;
  });

  public constructor(private readonly store: DownloadsStore) {
    void store.start();
  }

  protected async run(entry: DownloadEntry, command: DownloadCommand): Promise<void> {
    await this.store.run(entry, command);
  }

  protected async clearFinished(): Promise<void> {
    await this.store.clearFinished();
  }

  protected close(popover: Popover): void {
    popover.hide();
  }
}
