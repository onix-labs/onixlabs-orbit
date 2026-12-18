import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  Inject,
  type OnInit,
  signal,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Avatar } from '@pebble/components/avatar/avatar';
import { AvatarSize } from '@pebble/components/avatar/avatar-size';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Select } from '@pebble/components/select/select';
import { Switch } from '@pebble/components/switch/switch';
import { TextField } from '@pebble/components/text-field/text-field';
import type { DockAppState } from '@shared/dock/dock-app-state';
import type { DockIconOptions } from '@shared/dock/dock-icon-options';
import { DockIconSource } from '@shared/dock/dock-icon-source';
import type { DockUnreadSource } from '@shared/dock/dock-unread-source';
import type { DockUserAgent } from '@shared/dock/dock-user-agent';
import { isDockUnreadSource } from '@shared/dock/is-dock-unread-source';
import { isDockUserAgent } from '@shared/dock/is-dock-user-agent';
import type { UpdateDockAppRequest } from '@shared/dock/update-dock-app-request';

import { DockStore } from '../../services/dock-store';
import { readIconFile } from '../../services/read-icon-file';
import { toHomeUrl } from '../../services/to-home-url';
import type { DockAppEditorControls } from './dock-app-editor-controls';
import type { DockIconChoice } from './dock-icon-choice';
import { dockUnreadSourceHints, dockUnreadSourceOptions } from './dock-unread-source-options';
import { dockUserAgentOptions } from './dock-user-agent-options';

/**
 * Edits a docked app: its name, home address, icon, which signal its unread count follows, whether
 * it is muted, and the browser it says it is. Its sign-in is kept whatever changes. Closes with the change, or with nothing when cancelled.
 *
 * The icon is the site's sharp app icon, its favicon, or a picture of the user's: the site's two are
 * shown side by side, fetched from the app's page when the editor opens (at once from the last time).
 */
@Component({
  selector: 'app-dock-app-editor',
  imports: [ReactiveFormsModule, Avatar, Button, DialogShell, Select, Switch, TextField],
  templateUrl: './dock-app-editor.html',
  styleUrl: './dock-app-editor.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DockAppEditor implements OnInit {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly large: AvatarSize = AvatarSize.Large;
  protected readonly userAgentOptions: ReadonlyArray<SelectOption> = dockUserAgentOptions;
  protected readonly unreadSourceOptions: ReadonlyArray<SelectOption> = dockUnreadSourceOptions;
  protected readonly form: FormGroup<DockAppEditorControls>;
  protected readonly iconError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly addressError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  /** The site's icons; `undefined` while they are first fetched. */
  protected readonly options: WritableSignal<DockIconOptions | undefined>;
  protected readonly source: WritableSignal<DockIconSource>;
  /** The user's picture: the one the app has, or one just chosen. */
  protected readonly picture: WritableSignal<string | undefined>;
  protected readonly choices: Signal<ReadonlyArray<DockIconChoice>>;
  /** The icon the app will show, as far as is known here. */
  protected readonly iconUrl: Signal<string | undefined>;
  /** The site offered nothing, as when the app hasn't shown a page on its own site yet. */
  protected readonly hasNoSiteIcons: Signal<boolean>;
  /** What the chosen unread signal means, shown under the choice. */
  protected readonly unreadSourceHint: Signal<string>;
  private chosenIconUrl: string | undefined = undefined;

  public constructor(
    formBuilder: NonNullableFormBuilder,
    @Inject(DIALOG_DATA) protected readonly app: DockAppState,
    private readonly dialogRef: DialogRef<UpdateDockAppRequest>,
    private readonly store: DockStore,
  ) {
    this.form = formBuilder.group<DockAppEditorControls>({
      name: formBuilder.control<string>(app.name),
      homeUrl: formBuilder.control<string>(app.homeUrl),
      userAgent: formBuilder.control<string>(app.userAgent),
      unreadSource: formBuilder.control<string>(app.unreadSource),
      isMuted: formBuilder.control<boolean>(app.isMuted),
    });
    const unreadSource: Signal<string> = toSignal(this.form.controls.unreadSource.valueChanges, {
      initialValue: app.unreadSource,
    });
    this.unreadSourceHint = computed<string>((): string => dockUnreadSourceHints[toUnreadSource(unreadSource(), app)]);
    this.options = signal<DockIconOptions | undefined>(store.cachedIconOptions(app.id));
    this.source = signal<DockIconSource>(app.iconSource);
    this.picture = signal<string | undefined>(app.iconSource === DockIconSource.Chosen ? app.iconUrl : undefined);
    this.choices = computed<ReadonlyArray<DockIconChoice>>((): ReadonlyArray<DockIconChoice> => this.toChoices());
    this.iconUrl = computed<string | undefined>((): string | undefined => this.shownIcon());
    this.hasNoSiteIcons = computed<boolean>((): boolean => {
      const options: DockIconOptions | undefined = this.options();
      return options !== undefined && options.appIcon === undefined && options.favicon === undefined;
    });
  }

  public ngOnInit(): void {
    void this.loadIconOptions();
  }

  protected choose(source: DockIconSource): void {
    this.source.set(source);
    this.iconError.set(undefined);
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
    this.picture.set(url);
    this.source.set(DockIconSource.Chosen);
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
      ...this.unreadSourceChange(),
      ...this.iconChange(),
    });
  }

  // Shown at once from the last time, then brought up to date from the page as it is now.
  private async loadIconOptions(): Promise<void> {
    try {
      this.options.set(await this.store.iconOptions(this.app.id));
    } catch {
      // The icons are a nicety: without them the choice still stands, shown with the app's initial.
      this.options.set(this.options() ?? {});
    }
  }

  // Only when another signal was chosen.
  private unreadSourceChange(): Pick<UpdateDockAppRequest, 'unreadSource'> {
    const unreadSource: DockUnreadSource = toUnreadSource(this.form.controls.unreadSource.value, this.app);
    return unreadSource === this.app.unreadSource ? {} : { unreadSource };
  }

  // Only what changed: a new picture, or another of the site's icons.
  private iconChange(): Pick<UpdateDockAppRequest, 'iconSource' | 'chosenIconUrl'> {
    const source: DockIconSource = this.source();
    if (source === DockIconSource.Chosen) {
      return this.chosenIconUrl === undefined ? {} : { iconSource: source, chosenIconUrl: this.chosenIconUrl };
    }
    return source === this.app.iconSource ? {} : { iconSource: source };
  }

  private toChoices(): ReadonlyArray<DockIconChoice> {
    const options: DockIconOptions | undefined = this.options();
    const appIcon: string | undefined = options?.appIcon;
    const favicon: string | undefined = options?.favicon;
    const picture: string | undefined = this.picture();
    return [
      {
        source: DockIconSource.AppIcon,
        label: 'App icon',
        iconUrl: appIcon ?? favicon,
        note: appIcon === undefined && favicon !== undefined ? 'Same as favicon' : undefined,
        isAvailable: true,
      },
      { source: DockIconSource.Favicon, label: 'Favicon', iconUrl: favicon, note: undefined, isAvailable: true },
      {
        source: DockIconSource.Chosen,
        label: 'Your own image',
        iconUrl: picture,
        note: picture === undefined ? 'None chosen yet' : undefined,
        isAvailable: picture !== undefined,
      },
    ];
  }

  private shownIcon(): string | undefined {
    const source: DockIconSource = this.source();
    if (source === DockIconSource.Chosen) {
      return this.picture();
    }
    const options: DockIconOptions = this.options() ?? {};
    const siteIcon: string | undefined =
      source === DockIconSource.Favicon ? options.favicon : (options.appIcon ?? options.favicon);
    // Until the site's icon comes, the app keeps the one it has, unless that is the user's picture.
    return siteIcon ?? (this.app.iconSource === DockIconSource.Chosen ? undefined : this.app.iconUrl);
  }
}

// The select only offers the known signals; anything else keeps the app's own.
function toUnreadSource(value: string, app: DockAppState): DockUnreadSource {
  return isDockUnreadSource(value) ? value : app.unreadSource;
}
