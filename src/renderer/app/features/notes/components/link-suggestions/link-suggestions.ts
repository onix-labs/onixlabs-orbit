import {
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
} from '@angular/core';
import type { NoteLink } from '@shared/notes/note-link';

import type { CaretPoint } from '../../editing/caret-point';

/**
 * The notes offered while a `[[link` is typed, under the caret. The editor keeps focus and moves
 * through them with the arrow keys; a click chooses one without taking focus from the text.
 */
@Component({
  selector: 'app-link-suggestions',
  templateUrl: './link-suggestions.html',
  styleUrl: './link-suggestions.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LinkSuggestions {
  public readonly links: InputSignal<ReadonlyArray<NoteLink>> = input.required<ReadonlyArray<NoteLink>>();
  public readonly active: InputSignal<number> = input<number>(0);
  public readonly point: InputSignal<CaretPoint> = input<CaretPoint>({ top: 0, left: 0 });
  public readonly listId: InputSignal<string> = input<string>('note-link-suggestions');
  public readonly chosen: OutputEmitterRef<NoteLink> = output<NoteLink>();

  protected pick(event: MouseEvent, link: NoteLink): void {
    event.preventDefault();
    this.chosen.emit(link);
  }
}
