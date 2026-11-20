import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  type OnInit,
  output,
  type OutputEmitterRef,
  type Signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import { Icon } from '@pebble/components/icon/icon';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { TextField } from '@pebble/components/text-field/text-field';
import type { HistoryEntry } from '@shared/browser/history-entry';
import { debounceTime } from 'rxjs';

import { BrowsingHistory } from '../../services/browsing-history';
import { groupByDay } from './group-by-day';
import type { HistoryDay } from './history-day';
import type { HistorySearchControls } from './history-search-controls';

/**
 * Orbit's history page: every visit, newest first, grouped by day, with a search, and a way to
 * remove a visit or clear the lot.
 */
@Component({
  selector: 'app-history-page',
  imports: [ReactiveFormsModule, Button, EmptyState, Icon, TextField],
  templateUrl: './history-page.html',
  styleUrl: './history-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoryPage implements OnInit {
  public readonly navigate: OutputEmitterRef<string> = output<string>();

  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly danger: ButtonVariant = ButtonVariant.Danger;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly form: FormGroup<HistorySearchControls>;
  protected readonly days: Signal<ReadonlyArray<HistoryDay>>;
  protected readonly hasMore: Signal<boolean>;

  public constructor(
    private readonly history: BrowsingHistory,
    private readonly confirm: PebbleConfirm,
    formBuilder: NonNullableFormBuilder,
    destroyRef: DestroyRef,
  ) {
    this.form = formBuilder.group<HistorySearchControls>({ text: formBuilder.control<string>('') });
    this.days = computed<ReadonlyArray<HistoryDay>>((): ReadonlyArray<HistoryDay> =>
      groupByDay(history.entries(), new Date()),
    );
    this.hasMore = history.hasMore;
    this.form.controls.text.valueChanges
      .pipe(debounceTime(200), takeUntilDestroyed(destroyRef))
      .subscribe((text: string): void => {
        void this.history.search(text);
      });
  }

  public ngOnInit(): void {
    void this.history.search('');
  }

  protected timeOf(entry: HistoryEntry): string {
    return new Date(entry.visitedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }

  protected async remove(entry: HistoryEntry): Promise<void> {
    await this.history.remove(entry.id);
  }

  // Every visit goes, with no undo, so the user is asked first.
  protected async clear(): Promise<void> {
    const isSure: boolean = await this.confirm.ask({
      heading: 'Clear history?',
      message: 'Every page you visited goes from Orbit’s history. Bookmarks, passwords and site data stay.',
      confirmLabel: 'Clear history',
      destructive: true,
    });
    if (isSure) {
      await this.history.clear();
    }
  }

  protected async more(): Promise<void> {
    await this.history.loadMore();
  }
}
