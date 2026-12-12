import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Chip } from '@pebble/components/chip/chip';
import { Icon } from '@pebble/components/icon/icon';
import { TextField } from '@pebble/components/text-field/text-field';
import { Intent } from '@pebble/core/intent';
import { describeRepeat } from '@shared/todos/describe-repeat';
import type { ListSuggestion } from '@shared/todos/list-suggestion';
import { parseQuickAdd } from '@shared/todos/parse-quick-add';
import type { QuickAddResult } from '@shared/todos/quick-add-result';
import { suggestLists } from '@shared/todos/suggest-lists';
import type { TodoList } from '@shared/todos/todo-list';
import { TodoPriority } from '@shared/todos/todo-priority';

import { describeDue } from '../../utils/describe-due';
import type { QuickAddControls } from './quick-add-controls';

/**
 * Quick add: one line, read as it is typed (due day and time, repeat, priority, flag, tags, the
 * reminder and the `/list`), with what it understood shown as chips under it and the lists offered
 * while a `/list` is typed. The same in the to-dos page and the quick-add window over other apps.
 */
@Component({
  selector: 'app-quick-add-box',
  imports: [ReactiveFormsModule, Button, Chip, Icon, TextField],
  templateUrl: './quick-add-box.html',
  styleUrl: './quick-add-box.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuickAddBox {
  public readonly lists: InputSignal<ReadonlyArray<TodoList>> = input<ReadonlyArray<TodoList>>([]);
  public readonly today: InputSignal<string> = input.required<string>();
  /** A line to add, trimmed; the field empties itself. */
  public readonly added: OutputEmitterRef<string> = output<string>();

  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly info: Intent = Intent.Info;
  protected readonly form: FormGroup<QuickAddControls>;
  /** What quick add has understood so far. */
  protected readonly preview: Signal<ReadonlyArray<string>>;
  /** The lists that could finish a `/list` being typed; Tab takes the first. */
  protected readonly suggestions: Signal<ReadonlyArray<ListSuggestion>>;
  private readonly listNames: Signal<ReadonlyArray<string>> = computed<ReadonlyArray<string>>(
    (): ReadonlyArray<string> => this.lists().map((list: TodoList): string => list.name),
  );
  private readonly field: Signal<ElementRef<HTMLElement>> = viewChild.required('field', {
    read: ElementRef<HTMLElement>,
  });

  public constructor(formBuilder: NonNullableFormBuilder) {
    this.form = formBuilder.group<QuickAddControls>({ text: formBuilder.control<string>('') });
    const text: Signal<string> = toSignal(this.form.controls.text.valueChanges, { initialValue: '' });
    this.preview = computed<ReadonlyArray<string>>((): ReadonlyArray<string> => this.describe(text()));
    this.suggestions = computed<ReadonlyArray<ListSuggestion>>((): ReadonlyArray<ListSuggestion> =>
      suggestLists(text(), this.listNames()),
    );
  }

  public focus(): void {
    this.field().nativeElement.querySelector('input')?.focus();
  }

  protected add(): void {
    const text: string = this.form.controls.text.value.trim();
    if (text !== '') {
      this.added.emit(text);
    }
    this.form.controls.text.setValue('');
  }

  protected suggest(suggestion: ListSuggestion): void {
    this.form.controls.text.setValue(suggestion.text);
    this.focus();
  }

  /** Tab finishes a `/list` with the first list offered, and otherwise moves on as usual. */
  protected completeList(event: Event): void {
    const first: ListSuggestion | undefined = this.suggestions()[0];
    if (first !== undefined) {
      event.preventDefault();
      this.suggest(first);
    }
  }

  private describe(text: string): ReadonlyArray<string> {
    if (text.trim() === '') {
      return [];
    }
    const parsed: QuickAddResult = parseQuickAdd(text, new Date(), this.listNames());
    const parts: Array<string> = [];
    if (parsed.list !== undefined) {
      parts.push(`In ${parsed.list}`);
    }
    if (parsed.due !== undefined) {
      parts.push(describeDue(parsed.due, this.today()));
    }
    if (parsed.repeat !== undefined) {
      parts.push(describeRepeat(parsed.repeat));
    }
    if (parsed.priority !== undefined && parsed.priority !== TodoPriority.None) {
      parts.push(`${parsed.priority} priority`);
    }
    if (parsed.isFlagged) {
      parts.push('Flagged');
    }
    parts.push(...parsed.tags.map((tag: string): string => `#${tag}`));
    return parts;
  }
}
