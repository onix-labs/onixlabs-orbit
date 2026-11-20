import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  model,
  type ModelSignal,
  signal,
  untracked,
  type WritableSignal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import { List } from '@pebble/components/list/list';
import { ListItem } from '@pebble/components/list-item/list-item';
import { Offcanvas } from '@pebble/components/offcanvas/offcanvas';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import type { NoteRevision } from '@shared/notes/note-revision';
import type { NoteRevisionDetail } from '@shared/notes/note-revision-detail';

import { NotesStore } from '../../services/notes-store';
import { MarkdownPreview } from '../markdown-preview/markdown-preview';

/**
 * The open note's earlier versions in a side sheet: choose one to read it, and restore it if
 * wanted. Restoring keeps the current text as a version too, so nothing is lost either way.
 */
@Component({
  selector: 'app-revision-sheet',
  imports: [DatePipe, Button, EmptyState, List, ListItem, MarkdownPreview, Offcanvas],
  templateUrl: './revision-sheet.html',
  styleUrl: './revision-sheet.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RevisionSheet {
  public readonly open: ModelSignal<boolean> = model<boolean>(false);

  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly revisions: WritableSignal<ReadonlyArray<NoteRevision>> = signal<ReadonlyArray<NoteRevision>>([]);
  protected readonly selected: WritableSignal<NoteRevisionDetail | undefined> = signal<NoteRevisionDetail | undefined>(
    undefined,
  );

  public constructor(
    private readonly store: NotesStore,
    private readonly confirm: PebbleConfirm,
  ) {
    effect((): void => {
      if (this.open()) {
        untracked((): void => {
          void this.load();
        });
      }
    });
  }

  protected async choose(id: number): Promise<void> {
    this.selected.set(await this.store.revision(id));
  }

  protected async restore(revision: NoteRevisionDetail): Promise<void> {
    const confirmed: boolean = await this.confirm.ask({
      heading: 'Restore this version?',
      message: 'The note goes back to this version. Its text as it is now is kept as a version too.',
      confirmLabel: 'Restore',
    });
    if (confirmed) {
      await this.store.restoreRevision(revision.id);
      this.open.set(false);
    }
  }

  private async load(): Promise<void> {
    this.selected.set(undefined);
    const revisions: ReadonlyArray<NoteRevision> = await this.store.revisions();
    this.revisions.set(revisions);
    const newest: NoteRevision | undefined = revisions[0];
    if (newest !== undefined) {
      await this.choose(newest.id);
    }
  }
}
