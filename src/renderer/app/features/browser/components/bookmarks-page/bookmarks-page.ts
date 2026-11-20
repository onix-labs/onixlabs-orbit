import {
  ChangeDetectionStrategy,
  Component,
  computed,
  output,
  type OutputEmitterRef,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import {
  type AbstractControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  type ValidationErrors,
  Validators,
} from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import { BookmarkFolderId } from '@shared/browser/bookmark-folder-id';
import { BookmarkKind } from '@shared/browser/bookmark-kind';

import { BookmarksState } from '../../services/bookmarks-state';
import type { BookmarkRow } from './bookmark-row';
import { bookmarkRows } from './bookmark-rows';
import type { RenameFormControls } from './rename-form-controls';

const fixedFolders: ReadonlySet<string> = new Set<string>([BookmarkFolderId.Bar, BookmarkFolderId.Other]);

/**
 * Orbit's bookmarks page: every bookmark and folder, to open, rename, file, remove, import from
 * another browser or export.
 */
@Component({
  selector: 'app-bookmarks-page',
  imports: [ReactiveFormsModule, Button, Icon],
  templateUrl: './bookmarks-page.html',
  styleUrl: './bookmarks-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookmarksPage {
  public readonly navigate: OutputEmitterRef<string> = output<string>();

  protected readonly folder: BookmarkKind = BookmarkKind.Folder;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly rows: Signal<ReadonlyArray<BookmarkRow>>;
  protected readonly editing: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly status: WritableSignal<string> = signal<string>('');
  protected readonly form: FormGroup<RenameFormControls>;

  public constructor(
    private readonly state: BookmarksState,
    formBuilder: NonNullableFormBuilder,
  ) {
    this.rows = computed<ReadonlyArray<BookmarkRow>>((): ReadonlyArray<BookmarkRow> => bookmarkRows(state.bookmarks()));
    this.form = formBuilder.group<RenameFormControls>({
      title: formBuilder.control<string>('', {
        validators: (control: AbstractControl): ValidationErrors | null => Validators.required(control),
      }),
    });
  }

  protected isFixed(row: BookmarkRow): boolean {
    return fixedFolders.has(row.node.id);
  }

  protected edit(row: BookmarkRow): void {
    this.form.controls.title.setValue(row.node.title);
    this.editing.set(row.node.id);
  }

  protected async save(row: BookmarkRow): Promise<void> {
    if (this.form.invalid) {
      return;
    }
    await this.state.rename(row.node.id, this.form.controls.title.value.trim());
    this.editing.set(undefined);
  }

  protected async remove(row: BookmarkRow): Promise<void> {
    await this.state.remove(row.node.id);
  }

  protected async addFolder(row: BookmarkRow): Promise<void> {
    await this.state.addFolder(row.node.id, 'New Folder');
  }

  protected async moveUp(row: BookmarkRow): Promise<void> {
    if (row.parentId === undefined) {
      return;
    }
    const siblings: ReadonlyArray<BookmarkRow> = this.rows().filter(
      (candidate: BookmarkRow): boolean => candidate.parentId === row.parentId,
    );
    const index: number = siblings.indexOf(row);
    if (index > 0) {
      await this.state.move(row.node.id, row.parentId, index - 1);
    }
  }

  protected async importFile(): Promise<void> {
    const count: number = await this.state.import();
    this.status.set(count === 0 ? '' : `Imported ${String(count)} bookmarks into Other Bookmarks.`);
  }

  protected async exportFile(): Promise<void> {
    const saved: boolean = await this.state.export();
    this.status.set(saved ? 'Bookmarks exported.' : '');
  }
}
