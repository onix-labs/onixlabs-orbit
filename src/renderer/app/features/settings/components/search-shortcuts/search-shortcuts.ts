import { ChangeDetectionStrategy, Component, type OnInit, signal, type WritableSignal } from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import { Icon } from '@pebble/components/icon/icon';
import { TextField } from '@pebble/components/text-field/text-field';
import type { BrowserPreferences } from '@shared/browser/browser-preferences';
import type { SearchShortcut } from '@shared/browser/search-shortcut';
import { searchShortcutSchema } from '@shared/browser/search-shortcut-schema';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import type { SearchShortcutControls } from './search-shortcut-controls';

/**
 * The address bar's search shortcuts: a short word, then a space and words, searches one site
 * (`w cats` searches Wikipedia). Each can be removed, and new ones added with the site's search page.
 */
@Component({
  selector: 'app-search-shortcuts',
  imports: [ReactiveFormsModule, Button, Card, Icon, TextField],
  templateUrl: './search-shortcuts.html',
  styleUrl: './search-shortcuts.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchShortcuts implements OnInit {
  protected readonly shortcuts: WritableSignal<ReadonlyArray<SearchShortcut>> = signal<ReadonlyArray<SearchShortcut>>(
    [],
  );
  protected readonly error: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly form: FormGroup<SearchShortcutControls>;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;

  public constructor(
    private readonly bridge: OrbitBridge,
    formBuilder: NonNullableFormBuilder,
  ) {
    this.form = formBuilder.group<SearchShortcutControls>({
      keyword: formBuilder.control<string>(''),
      name: formBuilder.control<string>(''),
      url: formBuilder.control<string>(''),
    });
  }

  public ngOnInit(): void {
    void this.load();
  }

  protected async add(): Promise<void> {
    const shortcut: SearchShortcut = {
      keyword: this.form.controls.keyword.value.trim().toLowerCase(),
      name: this.form.controls.name.value.trim(),
      url: this.form.controls.url.value.trim(),
    };
    if (!searchShortcutSchema.safeParse(shortcut).success) {
      this.error.set('Give a short word (letters and numbers), a name, and a web address with %s where the words go.');
      return;
    }
    if (this.shortcuts().some((existing: SearchShortcut): boolean => existing.keyword === shortcut.keyword)) {
      this.error.set(`“${shortcut.keyword}” already searches another site.`);
      return;
    }
    this.error.set(undefined);
    await this.save([...this.shortcuts(), shortcut]);
    this.form.reset();
  }

  protected async remove(keyword: string): Promise<void> {
    await this.save(this.shortcuts().filter((shortcut: SearchShortcut): boolean => shortcut.keyword !== keyword));
  }

  private async save(shortcuts: ReadonlyArray<SearchShortcut>): Promise<void> {
    const current: BrowserPreferences = await this.bridge.browser.getPreferences();
    this.shortcuts.set(
      (await this.bridge.browser.updatePreferences({ ...current, searchShortcuts: shortcuts })).searchShortcuts,
    );
  }

  private async load(): Promise<void> {
    this.shortcuts.set((await this.bridge.browser.getPreferences()).searchShortcuts);
  }
}
