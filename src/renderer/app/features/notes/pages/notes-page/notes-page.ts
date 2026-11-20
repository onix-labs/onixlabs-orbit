import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type OnInit,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { SplitPane } from '@pebble/components/split-pane/split-pane';

import { NoteEditor } from '../../components/note-editor/note-editor';
import { NoteList } from '../../components/note-list/note-list';
import { NotesSidebar } from '../../components/notes-sidebar/notes-sidebar';
import { NotesStore } from '../../services/notes-store';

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
    '(document:keydown)': 'onKeydown($event)',
  },
})
export class NotesPage implements OnInit {
  protected readonly isFocused: Signal<boolean>;
  protected readonly paneSizes: WritableSignal<ReadonlyArray<number>> = signal<ReadonlyArray<number>>([232, 312]);

  public constructor(
    private readonly store: NotesStore,
    destroyRef: DestroyRef,
  ) {
    this.isFocused = store.isFocused;
    destroyRef.onDestroy((): void => {
      void store.stop();
    });
  }

  public ngOnInit(): void {
    void this.store.start();
  }

  /** Sends the last of the typing on its way; the main process finishes writing it. */
  protected onUnload(): void {
    void this.store.save();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.code === 'KeyN' && !event.shiftKey) {
      event.preventDefault();
      void this.store.create();
    }
  }
}
