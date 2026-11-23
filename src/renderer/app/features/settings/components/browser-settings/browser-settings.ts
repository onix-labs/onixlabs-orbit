import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type OnInit,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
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
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Switch } from '@pebble/components/switch/switch';
import { TextField } from '@pebble/components/text-field/text-field';
import { Intent } from '@pebble/core/intent';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import { InternalPage } from '@shared/browser/internal-page';
import { internalPageUrl } from '@shared/browser/internal-page-url';
import { isSearchTemplate } from '@shared/browser/is-search-template';
import { SearchEngine } from '@shared/browser/search-engine';
import { searchEngineNames } from '@shared/browser/search-engine-names';
import type { SearchSettings } from '@shared/browser/search-settings';
import { suggestionEndpoints } from '@shared/browser/suggestion-endpoints';
import { NewTabShows } from '@shared/models/new-tab-shows';

import { AppPath } from '../../../../app-path';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { SettingsState } from '../../../../core/settings/settings-state';
import { DefaultBrowser } from '../default-browser/default-browser';
import type { HomePageControls } from './home-page-controls';
import type { CustomEngineControls } from './custom-engine-controls';

const engineOptions: ReadonlyArray<SelectOption> = Object.values(SearchEngine).map(
  (engine: SearchEngine): SelectOption => ({ value: engine, label: searchEngineNames[engine] }),
);

const newTabOptions: ReadonlyArray<SelectOption> = [
  { value: NewTabShows.NewTabPage, label: 'Orbit’s new tab page' },
  { value: NewTabShows.HomePage, label: 'The home page' },
];

function isNewTabShows(value: string): value is NewTabShows {
  return Object.values<string>(NewTabShows).includes(value);
}

function isSearchEngine(value: string): value is SearchEngine {
  return Object.values<string>(SearchEngine).includes(value);
}

/**
 * The browser's settings: the home page and what new tabs show (app-wide), the search engine and suggestions (kept by the
 * browser), and the way to the browser's own pages for site permissions and clearing data. A chosen
 * engine and the suggestions switch apply at once; a custom engine once its address is saved.
 */
@Component({
  selector: 'app-browser-settings',
  imports: [ReactiveFormsModule, Button, Card, DefaultBrowser, Icon, Select, Switch, TextField],
  templateUrl: './browser-settings.html',
  styleUrl: './browser-settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrowserSettings implements OnInit {
  protected readonly form: FormGroup<HomePageControls>;
  protected readonly customEngine: FormGroup<CustomEngineControls>;
  protected readonly engines: ReadonlyArray<SelectOption> = engineOptions;
  protected readonly newTabOptions: ReadonlyArray<SelectOption> = newTabOptions;
  protected readonly engine: WritableSignal<SearchEngine> = signal<SearchEngine>(SearchEngine.DuckDuckGo);
  protected readonly suggestionsEnabled: WritableSignal<boolean> = signal<boolean>(true);
  protected readonly isCustom: Signal<boolean>;
  /** Where suggestions come from, as the switch's note says it: the engine, or nowhere. */
  protected readonly suggestionsNote: Signal<string>;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;

  public constructor(
    protected readonly settings: SettingsState,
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
    this.customEngine = formBuilder.group<CustomEngineControls>({
      customUrl: formBuilder.control<string>('', [
        (control: AbstractControl): ValidationErrors | null =>
          isSearchTemplate(String(control.value)) ? null : { searchTemplate: true },
      ]),
    });
    this.isCustom = computed<boolean>((): boolean => this.engine() === SearchEngine.Custom);
    this.suggestionsNote = computed<string>((): string => {
      const engine: SearchEngine = this.engine();
      if (suggestionEndpoints[engine] === undefined) {
        return engine === SearchEngine.Custom
          ? '(a custom engine gives none; bookmarks and history are still suggested)'
          : `(${searchEngineNames[engine]} gives none; bookmarks and history are still suggested)`;
      }
      return `(sends what you type in the address bar to ${searchEngineNames[engine]})`;
    });
  }

  public ngOnInit(): void {
    this.form.controls.homePage.setValue(this.settings.settings().homePage);
    void this.loadSearch();
  }

  protected async chooseEngine(value: string): Promise<void> {
    if (!isSearchEngine(value)) {
      return;
    }
    this.engine.set(value);
    // A custom engine is kept once its address is saved.
    if (value !== SearchEngine.Custom) {
      await this.saveSearch();
    }
  }

  protected async setSuggestions(isEnabled: boolean): Promise<void> {
    this.suggestionsEnabled.set(isEnabled);
    await this.saveSearch();
  }

  protected async saveCustomEngine(): Promise<void> {
    if (this.customEngine.invalid) {
      this.customEngine.markAllAsTouched();
      return;
    }
    if (await this.saveSearch()) {
      this.toasts.show('Search engine saved', Intent.Success);
    }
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

  protected async chooseNewTabShows(value: string): Promise<void> {
    if (!isNewTabShows(value) || value === this.settings.settings().newTabShows) {
      return;
    }
    try {
      await this.settings.update({ newTabShows: value });
    } catch {
      this.toasts.show('Orbit could not keep that choice.', Intent.Danger);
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

  private async loadSearch(): Promise<void> {
    const search: SearchSettings = await this.bridge.browser.getSearchSettings();
    this.engine.set(search.engine);
    this.suggestionsEnabled.set(search.suggestionsEnabled);
    this.customEngine.controls.customUrl.setValue(search.customUrl);
  }

  // A custom engine without a usable address is not sent; the field says why.
  private async saveSearch(): Promise<boolean> {
    const customUrl: string = this.customEngine.controls.customUrl.value.trim();
    if (this.engine() === SearchEngine.Custom && !isSearchTemplate(customUrl)) {
      return false;
    }
    try {
      await this.bridge.browser.updateSearchSettings({
        engine: this.engine(),
        // A custom address that isn't usable is not kept, even while another engine is chosen.
        customUrl: isSearchTemplate(customUrl) ? customUrl : '',
        suggestionsEnabled: this.suggestionsEnabled(),
      });
      this.customEngine.markAsPristine();
      return true;
    } catch {
      this.toasts.show('Orbit could not keep the search settings.', Intent.Danger);
      return false;
    }
  }
}
