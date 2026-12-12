import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type OnInit,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { SplitPane } from '@pebble/components/split-pane/split-pane';

import { NoteEditor } from '../../components/note-editor/note-editor';
import { NoteList } from '../../components/note-list/note-list';
import { NotesSidebar } from '../../components/notes-sidebar/notes-sidebar';
import { listenForNewItem } from '../../../../shared/parts/listen-for-new-item';
import { NotesStore } from '../../services/notes-store';
import { listenForToday } from './listen-for-today';

/**
 * Notes: notebooks, tags and pinned notes; the list; the open note. Focus mode leaves only the
 * note. The open note is saved when the user leaves the page or closes the window.
 */
@Component({
  selector: 'app-notes-page',
  imports: [NoteEditor, NoteList, NotesSidebar, SplitPane],
  templateUrl: './notes-page.html',
  styleUrl: './notes-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:beforeunload)': 'onUnload()',
  },
})
export class NotesPage implements OnInit {
  protected readonly isFocused: Signal<boolean>;
  protected readonly paneSizes: WritableSignal<ReadonlyArray<number>> = signal<ReadonlyArray<number>>([232, 312]);

  public constructor(
    private readonly store: NotesStore,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly destroyRef: DestroyRef,
  ) {
    this.isFocused = store.isFocused;
    this.destroyRef.onDestroy((): void => {
      void store.stop();
    });
  }

  // File › New (⌘N) brings the user here with `new=1`, and Today's Note (⇧⌘D) with `today=1`,
  // once the notes have loaded.
  public ngOnInit(): void {
    void this.startAndListen();
  }

  /** Sends the last of the typing on its way; the main process finishes writing it. */
  protected onUnload(): void {
    void this.store.save();
  }

  private async startAndListen(): Promise<void> {
    await this.store.start();
    listenForNewItem(this.route, this.router, this.destroyRef, (): void => {
      void this.store.create();
    });
    listenForToday(this.route, this.router, this.destroyRef, (): void => {
      void this.store.openToday();
    });
  }
}
