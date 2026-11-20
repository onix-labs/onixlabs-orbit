import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  type InputSignalWithTransform,
  output,
  type OutputEmitterRef,
  type Signal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import { ProgressBar } from '@pebble/components/progress-bar/progress-bar';
import { Intent } from '@pebble/core/intent';
import { describeDownload } from '@shared/downloads/describe-download';
import type { DownloadCommand } from '@shared/downloads/download-command';
import { downloadCommandsFor } from '@shared/downloads/download-commands-for';
import type { DownloadEntry } from '@shared/downloads/download-entry';
import { DownloadState } from '@shared/downloads/download-state';
import { isActiveDownload } from '@shared/downloads/is-active-download';

import type { DownloadCommandOption } from './download-command-option';
import { downloadCommandOptions } from './download-command-options';

/**
 * One download: its name, how it is going, and the commands that fit it now. A `compact` row (in
 * the downloads popover) leaves out where it came from.
 */
@Component({
  selector: 'app-download-row',
  imports: [Button, Icon, ProgressBar],
  templateUrl: './download-row.html',
  styleUrl: './download-row.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-state]': 'entry().state',
  },
})
export class DownloadRow {
  public readonly entry: InputSignal<DownloadEntry> = input.required<DownloadEntry>();
  public readonly compact: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly commandChosen: OutputEmitterRef<DownloadCommand> = output<DownloadCommand>();

  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly status: Signal<string> = computed<string>((): string => describeDownload(this.entry()));
  protected readonly isActive: Signal<boolean> = computed<boolean>((): boolean => isActiveDownload(this.entry()));
  protected readonly isWarning: Signal<boolean> = computed<boolean>(
    (): boolean => this.entry().state === DownloadState.AwaitingConfirmation,
  );
  protected readonly isFailed: Signal<boolean> = computed<boolean>((): boolean => {
    const state: DownloadState = this.entry().state;
    return state === DownloadState.Interrupted || state === DownloadState.Cancelled;
  });
  protected readonly progressIntent: Signal<Intent> = computed<Intent>((): Intent =>
    this.entry().state === DownloadState.Paused ? Intent.Neutral : Intent.Primary,
  );
  /** The bar's value; none (a sliding bar) while the size is unknown. */
  protected readonly progress: Signal<number | undefined> = computed<number | undefined>((): number | undefined => {
    const entry: DownloadEntry = this.entry();
    return entry.totalBytes > 0 ? (entry.receivedBytes / entry.totalBytes) * 100 : undefined;
  });
  // Where the file itself came from: the page open when it started may be unrelated (a typed or
  // pasted address downloads over whatever page the tab was showing).
  protected readonly source: Signal<string> = computed<string>((): string => {
    const entry: DownloadEntry = this.entry();
    try {
      return new URL(entry.url).host;
    } catch {
      return '';
    }
  });
  protected readonly options: Signal<ReadonlyArray<DownloadCommandOption>> = computed<
    ReadonlyArray<DownloadCommandOption>
  >((): ReadonlyArray<DownloadCommandOption> =>
    downloadCommandsFor(this.entry()).flatMap((command: DownloadCommand): ReadonlyArray<DownloadCommandOption> => {
      const option: DownloadCommandOption | undefined = downloadCommandOptions.get(command);
      return option === undefined ? [] : [option];
    }),
  );
}
