import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Inject, signal, type WritableSignal } from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Icon } from '@pebble/components/icon/icon';
import { Switch } from '@pebble/components/switch/switch';
import { TextField } from '@pebble/components/text-field/text-field';
import type { AddDockAppRequest } from '@shared/dock/add-dock-app-request';
import type { DockSuggestion } from '@shared/dock/dock-suggestion';
import { dockSuggestions } from '@shared/dock/dock-suggestions';

import type { DockTabCandidate } from '../../services/dock-tab-candidate';
import { toHomeUrl } from '../../services/to-home-url';
import type { DockAddDialogData } from './dock-add-dialog-data';
import type { DockAddFormControls } from './dock-add-form-controls';

/**
 * Docks a site: the current tab (signed in as it is), one of the suggested sites, or any address.
 * Closes with the request, or with nothing when cancelled.
 */
@Component({
  selector: 'app-dock-add-dialog',
  imports: [ReactiveFormsModule, Button, DialogShell, Icon, Switch, TextField],
  templateUrl: './dock-add-dialog.html',
  styleUrl: './dock-add-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DockAddDialog {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly suggestions: ReadonlyArray<DockSuggestion> = dockSuggestions;
  protected readonly currentTab: DockTabCandidate | undefined;
  protected readonly form: FormGroup<DockAddFormControls>;
  protected readonly addressError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  private iconUrl: string | undefined = undefined;

  public constructor(
    formBuilder: NonNullableFormBuilder,
    private readonly dialogRef: DialogRef<AddDockAppRequest>,
    @Inject(DIALOG_DATA) data: DockAddDialogData,
  ) {
    this.currentTab = data.currentTab;
    this.form = formBuilder.group<DockAddFormControls>({
      name: formBuilder.control<string>(''),
      homeUrl: formBuilder.control<string>(''),
      copySignIn: formBuilder.control<boolean>(false),
    });
    if (this.currentTab !== undefined) {
      this.useCurrentTab();
    }
  }

  protected useCurrentTab(): void {
    const tab: DockTabCandidate | undefined = this.currentTab;
    if (tab !== undefined) {
      this.form.setValue({ name: tab.name, homeUrl: tab.url, copySignIn: true });
      this.iconUrl = tab.iconUrl;
      this.addressError.set(undefined);
    }
  }

  protected choose(suggestion: DockSuggestion): void {
    this.form.setValue({ name: suggestion.name, homeUrl: suggestion.homeUrl, copySignIn: false });
    this.iconUrl = undefined;
    this.addressError.set(undefined);
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  protected save(): void {
    const homeUrl: string | undefined = toHomeUrl(this.form.controls.homeUrl.value);
    if (homeUrl === undefined) {
      this.addressError.set('Enter a web address, such as notion.so.');
      return;
    }
    const name: string = this.form.controls.name.value.trim() || new URL(homeUrl).hostname;
    // The tab's icon belongs to the tab's address; once another address is typed, the site's own is fetched.
    const tabUrl: string | undefined = this.currentTab === undefined ? undefined : toHomeUrl(this.currentTab.url);
    const iconUrl: string | undefined = homeUrl === tabUrl ? this.iconUrl : undefined;
    this.dialogRef.close({
      name: name.slice(0, 80),
      homeUrl,
      copyBrowserSignIn: this.form.controls.copySignIn.value,
      ...(iconUrl === undefined ? {} : { iconUrl }),
    });
  }
}
