import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type OnInit,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Card } from '@pebble/components/card/card';
import { Checkbox } from '@pebble/components/checkbox/checkbox';
import { Switch } from '@pebble/components/switch/switch';
import type { BrowserPreferences } from '@shared/browser/browser-preferences';
import type { SpellCheckOptions } from '@shared/browser/spell-check-options';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import type { SpellCheckChoice } from './spell-check-choice';

/** Chromium checks every language chosen at once; more than this slows typing. */
const mostChosen: number = 4;

/**
 * Which languages spell-check uses: the system's (the default), or those the user ticks from the
 * ones Orbit has. On a Mac the system's own checker picks them, so the card says where to change them.
 */
@Component({
  selector: 'app-spelling-settings',
  imports: [Card, Checkbox, Switch],
  templateUrl: './spelling-settings.html',
  styleUrl: './spelling-settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpellingSettings implements OnInit {
  protected readonly options: WritableSignal<SpellCheckOptions | undefined> = signal<SpellCheckOptions | undefined>(
    undefined,
  );
  protected readonly chosen: WritableSignal<ReadonlyArray<string>> = signal<ReadonlyArray<string>>([]);
  protected readonly usesSystem: Signal<boolean> = computed<boolean>(
    (): boolean => this.chosen().length === 0 && !this.isPicking(),
  );
  protected readonly systemNames: Signal<string> = computed<string>((): string => {
    const system: ReadonlyArray<string> = this.options()?.system ?? [];
    return system.length === 0
      ? 'none Orbit has'
      : system.map((language: string): string => nameOf(language)).join(', ');
  });
  protected readonly choices: Signal<ReadonlyArray<SpellCheckChoice>> = computed<ReadonlyArray<SpellCheckChoice>>(
    (): ReadonlyArray<SpellCheckChoice> => {
      const chosen: ReadonlyArray<string> = this.chosen();
      return (this.options()?.available ?? []).map((language: string): SpellCheckChoice => ({
        language,
        name: nameOf(language),
        isChosen: chosen.includes(language),
        isDisabled: !chosen.includes(language) && chosen.length >= mostChosen,
      }));
    },
  );
  // The list shows while the user picks, even before the first tick (when the system's languages
  // match none Orbit has, there is nothing to start from).
  private readonly isPicking: WritableSignal<boolean> = signal<boolean>(false);

  public constructor(private readonly bridge: OrbitBridge) {}

  public ngOnInit(): void {
    void this.load();
  }

  protected async setUsesSystem(isOn: boolean): Promise<void> {
    // Turning the system's off starts from the system's, so the list shows what was in use.
    this.isPicking.set(!isOn);
    await this.save(isOn ? [] : (this.options()?.system.slice(0, mostChosen) ?? []));
  }

  protected async setChosen(language: string, isChosen: boolean): Promise<void> {
    const others: ReadonlyArray<string> = this.chosen().filter((each: string): boolean => each !== language);
    const languages: ReadonlyArray<string> = isChosen ? [...others, language].slice(0, mostChosen) : others;
    // Unticking the last goes back to the system's.
    this.isPicking.set(languages.length > 0);
    await this.save(languages);
  }

  private async save(languages: ReadonlyArray<string>): Promise<void> {
    const current: BrowserPreferences = await this.bridge.browser.getPreferences();
    const kept: BrowserPreferences = await this.bridge.browser.updatePreferences({
      ...current,
      spellCheckLanguages: languages,
    });
    this.chosen.set(kept.spellCheckLanguages);
  }

  private async load(): Promise<void> {
    const [options, preferences] = await Promise.all([
      this.bridge.browser.getSpellCheckOptions(),
      this.bridge.browser.getPreferences(),
    ]);
    this.options.set(options);
    this.chosen.set(preferences.spellCheckLanguages);
  }
}

function nameOf(language: string): string {
  try {
    return new Intl.DisplayNames(undefined, { type: 'language' }).of(language) ?? language;
  } catch {
    return language;
  }
}
