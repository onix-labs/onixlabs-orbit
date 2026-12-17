import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Inject, signal, type WritableSignal } from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Avatar } from '@pebble/components/avatar/avatar';
import { AvatarSize } from '@pebble/components/avatar/avatar-size';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Select } from '@pebble/components/select/select';
import { Switch } from '@pebble/components/switch/switch';
import { TextField } from '@pebble/components/text-field/text-field';
import type { DockAppState } from '@shared/dock/dock-app-state';
import type { DockUserAgent } from '@shared/dock/dock-user-agent';
import { isDockUserAgent } from '@shared/dock/is-dock-user-agent';
import type { UpdateDockAppRequest } from '@shared/dock/update-dock-app-request';

import { readIconFile } from '../../services/read-icon-file';
import { toHomeUrl } from '../../services/to-home-url';
import type { DockAppEditorControls } from './dock-app-editor-controls';
import { dockUserAgentOptions } from './dock-user-agent-options';

/**
 * Edits a docked app: its name, home address, icon, whether it is muted, and the browser it says it
 * is. Its sign-in is kept whatever changes. Closes with the change, or with nothing when cancelled.
 */
@Component({
  selector: 'app-dock-app-editor',
  imports: [ReactiveFormsModule, Avatar, Button, DialogShell, Select, Switch, TextField],
  templateUrl: './dock-app-editor.html',
  styleUrl: './dock-app-editor.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DockAppEditor {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly large: AvatarSize = AvatarSize.Large;
  protected readonly userAgentOptions: ReadonlyArray<SelectOption> = dockUserAgentOptions;
  protected readonly form: FormGroup<DockAppEditorControls>;
  protected readonly iconUrl: WritableSignal<string | undefined>;
  protected readonly iconError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly addressError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  private chosenIconUrl: string | undefined = undefined;
  private useSiteIcon: boolean = false;

  public constructor(
    formBuilder: NonNullableFormBuilder,
    @Inject(DIALOG_DATA) protected readonly app: DockAppState,
    private readonly dialogRef: DialogRef<UpdateDockAppRequest>,
  ) {
    this.form = formBuilder.group<DockAppEditorControls>({
      name: formBuilder.control<string>(app.name),
      homeUrl: formBuilder.control<string>(app.homeUrl),
      userAgent: formBuilder.control<string>(app.userAgent),
      isMuted: formBuilder.control<boolean>(app.isMuted),
    });
    this.iconUrl = signal<string | undefined>(app.iconUrl);
  }

  protected async chooseIcon(event: Event): Promise<void> {
    const input: EventTarget | null = event.target;
    const file: File | undefined = input instanceof HTMLInputElement ? input.files?.[0] : undefined;
    if (file === undefined) {
      return;
    }
    const url: string | undefined = await readIconFile(file);
    if (url === undefined) {
      this.iconError.set('Choose a PNG, JPEG, SVG or WebP image under 256 KB.');
      return;
    }
    this.iconError.set(undefined);
    this.chosenIconUrl = url;
    this.useSiteIcon = false;
    this.iconUrl.set(url);
  }

  protected useSiteIconAgain(): void {
    this.chosenIconUrl = undefined;
    this.useSiteIcon = true;
    this.iconError.set(undefined);
    // The icon kept may be a wrong one, caught from another site, so it is fetched again from the site.
    this.iconUrl.set(undefined);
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
    const name: string = this.form.controls.name.value.trim() || this.app.name;
    const chosen: string = this.form.controls.userAgent.value;
    const userAgent: DockUserAgent = isDockUserAgent(chosen) ? chosen : this.app.userAgent;
    this.dialogRef.close({
      appId: this.app.id,
      name: name.slice(0, 80),
      homeUrl,
      userAgent,
      isMuted: this.form.controls.isMuted.value,
      ...(this.chosenIconUrl === undefined ? {} : { chosenIconUrl: this.chosenIconUrl }),
      ...(this.useSiteIcon ? { useSiteIcon: true } : {}),
    });
  }
}
