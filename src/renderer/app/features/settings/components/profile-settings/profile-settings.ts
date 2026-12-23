import {
  ChangeDetectionStrategy,
  Component,
  type OnDestroy,
  type OnInit,
  signal,
  type WritableSignal,
} from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Badge } from '@pebble/components/badge/badge';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import { TextField } from '@pebble/components/text-field/text-field';
import type { BrowserProfile } from '@shared/browser/profiles/browser-profile';
import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import type { ProfileChangeResult } from '@shared/browser/profiles/profile-change-result';
import { ProfileColor } from '@shared/browser/profiles/profile-color';
import type { ProfilesState } from '@shared/browser/profiles/profiles-state';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import type { ProfileControls } from './profile-controls';

/** The longest name a profile takes. */
const longestName: number = 40;

/**
 * The browser's profiles: opening a window in one, making, renaming, recolouring and deleting them.
 * Deleting says what goes, and asks first.
 */
@Component({
  selector: 'app-profile-settings',
  imports: [ReactiveFormsModule, Badge, Button, Card, TextField],
  templateUrl: './profile-settings.html',
  styleUrl: './profile-settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileSettings implements OnInit, OnDestroy {
  protected readonly state: WritableSignal<ProfilesState> = signal<ProfilesState>({
    profiles: [],
    currentId: defaultProfileId,
  });
  /** The profile being changed, or `undefined` while the form makes a new one. */
  protected readonly editing: WritableSignal<BrowserProfile | undefined> = signal<BrowserProfile | undefined>(
    undefined,
  );
  protected readonly isFormOpen: WritableSignal<boolean> = signal<boolean>(false);
  /** The profile the user is asked about deleting. */
  protected readonly removing: WritableSignal<BrowserProfile | undefined> = signal<BrowserProfile | undefined>(
    undefined,
  );
  protected readonly isBusy: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly color: WritableSignal<ProfileColor> = signal<ProfileColor>(ProfileColor.Coral);
  protected readonly error: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly form: FormGroup<ProfileControls>;
  protected readonly colors: ReadonlyArray<ProfileColor> = Object.values(ProfileColor);
  protected readonly firstId: string = defaultProfileId;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly danger: ButtonVariant = ButtonVariant.Danger;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  private unsubscribe: Unsubscribe | undefined = undefined;

  public constructor(
    private readonly bridge: OrbitBridge,
    formBuilder: NonNullableFormBuilder,
  ) {
    this.form = formBuilder.group<ProfileControls>({ name: formBuilder.control<string>('') });
  }

  public ngOnInit(): void {
    this.unsubscribe = this.bridge.browser.onProfilesChanged((state: ProfilesState): void => {
      this.state.set(state);
    });
    void this.load();
  }

  public ngOnDestroy(): void {
    this.unsubscribe?.();
  }

  protected openWindow(profile: BrowserProfile): void {
    void this.bridge.browser.openProfileWindow({ id: profile.id });
  }

  protected edit(profile: BrowserProfile | undefined): void {
    this.removing.set(undefined);
    this.error.set(undefined);
    this.editing.set(profile);
    this.form.setValue({ name: profile?.name ?? '' });
    this.color.set(profile?.color ?? this.unusedColor());
    this.isFormOpen.set(true);
  }

  protected closeForm(): void {
    this.error.set(undefined);
    this.isFormOpen.set(false);
  }

  protected async save(): Promise<void> {
    const name: string = this.form.controls.name.value.trim();
    if (name === '' || name.length > longestName) {
      this.error.set(`Give the profile a name of up to ${String(longestName)} letters.`);
      return;
    }
    const editing: BrowserProfile | undefined = this.editing();
    const color: ProfileColor = this.color();
    const isSaved: boolean = await this.change(
      editing === undefined
        ? this.bridge.browser.createProfile({ name, color })
        : this.bridge.browser.updateProfile({ id: editing.id, name, color }),
    );
    if (isSaved) {
      this.isFormOpen.set(false);
    }
  }

  protected askToRemove(profile: BrowserProfile): void {
    this.isFormOpen.set(false);
    this.error.set(undefined);
    this.removing.set(profile);
  }

  protected keep(): void {
    this.removing.set(undefined);
  }

  protected async remove(profile: BrowserProfile): Promise<void> {
    await this.change(this.bridge.browser.removeProfile({ id: profile.id }));
    this.removing.set(undefined);
  }

  private async change(change: Promise<ProfileChangeResult>): Promise<boolean> {
    this.isBusy.set(true);
    try {
      const result: ProfileChangeResult = await change;
      this.state.set(result.state);
      this.error.set(result.problem);
      return result.problem === undefined;
    } catch {
      this.error.set('Orbit couldn’t do that. Try again.');
      return false;
    } finally {
      this.isBusy.set(false);
    }
  }

  // A new profile starts in a colour no other has, so two windows are told apart at a glance.
  private unusedColor(): ProfileColor {
    const used: ReadonlySet<ProfileColor> = new Set<ProfileColor>(
      this.state().profiles.map((profile: BrowserProfile): ProfileColor => profile.color),
    );
    return this.colors.find((color: ProfileColor): boolean => !used.has(color)) ?? ProfileColor.Coral;
  }

  private async load(): Promise<void> {
    this.state.set(await this.bridge.browser.listProfiles());
  }
}
