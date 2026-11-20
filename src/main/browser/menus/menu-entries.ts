import type { MenuEntry } from '@shared/popups/menu-entry';
import { MenuEntryKind } from '@shared/popups/menu-entry-kind';

/**
 * Builds pop-up menu lines with fewer words.
 */
export class MenuEntries {
  private readonly entries: Array<MenuEntry> = [];
  private separators: number = 0;

  public item(id: string, label: string, details: Omit<MenuEntry, 'kind' | 'id' | 'label'> = {}): this {
    this.entries.push({ kind: MenuEntryKind.Item, id, label, ...details });
    return this;
  }

  public heading(label: string): this {
    this.entries.push({ kind: MenuEntryKind.Heading, id: `heading-${label}`, label });
    return this;
  }

  /** Adds a line between groups; never two in a row, nor one at the start. */
  public separator(): this {
    const last: MenuEntry | undefined = this.entries.at(-1);
    if (last !== undefined && last.kind !== MenuEntryKind.Separator) {
      this.entries.push({ kind: MenuEntryKind.Separator, id: `separator-${String(this.separators++)}`, label: '' });
    }
    return this;
  }

  public build(): ReadonlyArray<MenuEntry> {
    const last: MenuEntry | undefined = this.entries.at(-1);
    return last?.kind === MenuEntryKind.Separator ? this.entries.slice(0, -1) : [...this.entries];
  }
}
