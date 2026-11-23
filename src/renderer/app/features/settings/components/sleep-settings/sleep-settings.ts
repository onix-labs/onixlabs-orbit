import { ChangeDetectionStrategy, Component, type OnInit, signal, type WritableSignal } from '@angular/core';
import { Card } from '@pebble/components/card/card';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import type { BrowserPreferences } from '@shared/browser/browser-preferences';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

const sleepOptions: ReadonlyArray<SelectOption> = [
  { value: '15', label: 'After 15 minutes' },
  { value: '30', label: 'After 30 minutes' },
  { value: '60', label: 'After an hour' },
  { value: '120', label: 'After 2 hours' },
  { value: '240', label: 'After 4 hours' },
  { value: '0', label: 'Never' },
];

/**
 * When tabs not looked at go to sleep: their pages are put away to free memory and load again when
 * shown. Tabs playing sound, holding typed text, using a camera, microphone or screen, and pinned
 * tabs never sleep.
 */
@Component({
  selector: 'app-sleep-settings',
  imports: [Card, Select],
  templateUrl: './sleep-settings.html',
  styleUrl: './sleep-settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SleepSettings implements OnInit {
  protected readonly options: ReadonlyArray<SelectOption> = sleepOptions;
  protected readonly minutes: WritableSignal<string> = signal<string>('60');

  public constructor(private readonly bridge: OrbitBridge) {}

  public ngOnInit(): void {
    void this.load();
  }

  protected async choose(value: string): Promise<void> {
    const minutes: number = Number(value);
    if (!sleepOptions.some((option: SelectOption): boolean => option.value === value) || !Number.isInteger(minutes)) {
      return;
    }
    this.minutes.set(value);
    const current: BrowserPreferences = await this.bridge.browser.getPreferences();
    const kept: BrowserPreferences = await this.bridge.browser.updatePreferences({
      ...current,
      sleepTabsAfterMinutes: minutes,
    });
    this.minutes.set(String(kept.sleepTabsAfterMinutes));
  }

  private async load(): Promise<void> {
    this.minutes.set(String((await this.bridge.browser.getPreferences()).sleepTabsAfterMinutes));
  }
}
