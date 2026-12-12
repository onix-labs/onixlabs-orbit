import {
  ChangeDetectionStrategy,
  Component,
  computed,
  model,
  type ModelSignal,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import { List } from '@pebble/components/list/list';
import { ListItem } from '@pebble/components/list-item/list-item';
import { Offcanvas } from '@pebble/components/offcanvas/offcanvas';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import type { NoteTemplate } from '@shared/notes/note-template';

import { NotesStore } from '../../services/notes-store';
import { MarkdownPreview } from '../markdown-preview/markdown-preview';

/**
 * The note templates in a side sheet: read each, start a note from it, choose the one the daily
 * note is made from, or delete it. A template is changed by starting a note from it, editing that
 * and saving it again under the same name.
 */
@Component({
  selector: 'app-template-sheet',
  imports: [Button, EmptyState, List, ListItem, MarkdownPreview, Offcanvas],
  templateUrl: './template-sheet.html',
  styleUrl: './template-sheet.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TemplateSheet {
  public readonly open: ModelSignal<boolean> = model<boolean>(false);

  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly danger: ButtonVariant = ButtonVariant.Danger;
  protected readonly placeholders: string = '{{date}}, {{today}} and {{time}}';
  protected readonly templates: Signal<ReadonlyArray<NoteTemplate>>;
  protected readonly chosenId: WritableSignal<number | undefined> = signal<number | undefined>(undefined);
  protected readonly selected: Signal<NoteTemplate | undefined>;

  public constructor(
    private readonly store: NotesStore,
    private readonly confirm: PebbleConfirm,
  ) {
    this.templates = store.templates;
    this.selected = computed<NoteTemplate | undefined>((): NoteTemplate | undefined => {
      const all: ReadonlyArray<NoteTemplate> = this.templates();
      return all.find((template: NoteTemplate): boolean => template.id === this.chosenId()) ?? all[0];
    });
  }

  protected choose(id: number): void {
    this.chosenId.set(id);
  }

  protected async use(template: NoteTemplate): Promise<void> {
    this.open.set(false);
    await this.store.createFromTemplate(template.id);
  }

  protected async setDaily(id: number | undefined): Promise<void> {
    await this.store.setDailyTemplate(id);
  }

  protected async remove(template: NoteTemplate): Promise<void> {
    const confirmed: boolean = await this.confirm.ask({
      heading: `Delete “${template.name}”?`,
      message: 'Notes already made from it stay as they are.',
      confirmLabel: 'Delete template',
      destructive: true,
    });
    if (confirmed) {
      await this.store.deleteTemplate(template.id);
    }
  }
}
