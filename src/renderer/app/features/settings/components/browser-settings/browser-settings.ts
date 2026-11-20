import { ChangeDetectionStrategy, Component, type OnInit } from '@angular/core';
import {
  type AbstractControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  type ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import { Icon } from '@pebble/components/icon/icon';
import { TextField } from '@pebble/components/text-field/text-field';
import { Intent } from '@pebble/core/intent';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import { InternalPage } from '@shared/browser/internal-page';
import { internalPageUrl } from '@shared/browser/internal-page-url';

import { AppPath } from '../../../../app-path';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { SettingsState } from '../../../../core/settings/settings-state';
import type { HomePageControls } from './home-page-controls';

/**
 * The browser's app-wide settings: the home page, the search engine, and the way to the browser's
 * own pages for site permissions and clearing data, which stay where the browser keeps them.
 */
@Component({
  selector: 'app-browser-settings',
  imports: [ReactiveFormsModule, Button, Card, Icon, TextField],
  templateUrl: './browser-settings.html',
  styleUrl: './browser-settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrowserSettings implements OnInit {
  protected readonly form: FormGroup<HomePageControls>;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;

  public constructor(
    private readonly settings: SettingsState,
    private readonly bridge: OrbitBridge,
    private readonly router: Router,
    private readonly toasts: PebbleToasts,
    formBuilder: NonNullableFormBuilder,
  ) {
    this.form = formBuilder.group<HomePageControls>({
      homePage: formBuilder.control<string>('', [
        (control: AbstractControl): ValidationErrors | null => Validators.required(control),
        Validators.pattern(/^https?:\/\/\S+$/),
      ]),
    });
  }

  public ngOnInit(): void {
    this.form.controls.homePage.setValue(this.settings.settings().homePage);
  }

  protected async saveHomePage(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    try {
      await this.settings.update({ homePage: this.form.controls.homePage.value.trim() });
      this.form.markAsPristine();
      this.toasts.show('Home page saved', Intent.Success);
    } catch {
      this.toasts.show('Orbit could not use that address as the home page.', Intent.Danger);
    }
  }

  protected async openSitePermissions(): Promise<void> {
    await this.bridge.browser.newTab({ input: internalPageUrl(InternalPage.Permissions) });
    await this.router.navigate(['/', AppPath.Browser]);
  }

  // The browser asks which data to clear over its own page, so it is shown first.
  protected async clearBrowsingData(): Promise<void> {
    await this.router.navigate(['/', AppPath.Browser]);
    await this.bridge.browser.clearBrowsingData();
  }
}
