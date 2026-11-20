import { ChangeDetectionStrategy, Component, computed, type Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { Card } from '@pebble/components/card/card';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import type { DownloadCommand } from '@shared/downloads/download-command';
import type { DownloadEntry } from '@shared/downloads/download-entry';
import { isFinishedDownload } from '@shared/downloads/is-finished-download';

import { DownloadRow } from '../../components/download-row/download-row';
import { DownloadSettingsCard } from '../../components/download-settings-card/download-settings-card';
import { DownloadsStore } from '../../services/downloads-store';
import type { DownloadsSearchControls } from './downloads-search-controls';

/**
 * Every download, searchable by name or address, with its commands, and the download settings.
 */
@Component({
  selector: 'app-downloads-page',
  imports: [ReactiveFormsModule, Button, Card, EmptyState, TextField, DownloadRow, DownloadSettingsCard],
  templateUrl: './downloads-page.html',
  styleUrl: './downloads-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DownloadsPage {
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly search: TextFieldType = TextFieldType.Search;
  protected readonly form: FormGroup<DownloadsSearchControls>;
  protected readonly hasAny: Signal<boolean> = computed<boolean>((): boolean => this.store.entries().length > 0);
  protected readonly hasFinished: Signal<boolean> = computed<boolean>((): boolean =>
    this.store.entries().some(isFinishedDownload),
  );
  protected readonly shown: Signal<ReadonlyArray<DownloadEntry>>;

  public constructor(
    private readonly store: DownloadsStore,
    formBuilder: NonNullableFormBuilder,
  ) {
    void store.start();
    this.form = formBuilder.group<DownloadsSearchControls>({ query: formBuilder.control<string>('') });
    const query: Signal<string> = toSignal(this.form.controls.query.valueChanges, { initialValue: '' });
    this.shown = computed<ReadonlyArray<DownloadEntry>>((): ReadonlyArray<DownloadEntry> => {
      const words: ReadonlyArray<string> = query().trim().toLowerCase().split(/\s+/).filter(Boolean);
      return this.store
        .entries()
        .filter((entry: DownloadEntry): boolean =>
          words.every(
            (word: string): boolean =>
              entry.fileName.toLowerCase().includes(word) || entry.url.toLowerCase().includes(word),
          ),
        );
    });
  }

  protected async run(entry: DownloadEntry, command: DownloadCommand): Promise<void> {
    await this.store.run(entry, command);
  }

  protected async clearFinished(): Promise<void> {
    await this.store.clearFinished();
  }
}
