import { DOCUMENT } from '@angular/common';
import { computed, Inject, Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import type { ColorScheme } from '@shared/models/color-scheme';
import { defaultSettings } from '@shared/models/default-settings';
import type { OrbitSettings } from '@shared/models/orbit-settings';
import type { SettingsUpdate } from '@shared/models/settings-update';

import { OrbitBridge } from '../platform/orbit-bridge';

/**
 * The app-wide settings as this window sees them. Follows changes made in any window, and applies
 * the colour scheme to the page so Pebble picks the right palette.
 */
@Injectable({ providedIn: 'root' })
export class SettingsState {
  private readonly current: WritableSignal<OrbitSettings> = signal<OrbitSettings>(defaultSettings);

  public readonly settings: Signal<OrbitSettings> = this.current.asReadonly();
  public readonly colorScheme: Signal<ColorScheme> = computed<ColorScheme>(
    (): ColorScheme => this.current().colorScheme,
  );

  public constructor(
    private readonly bridge: OrbitBridge,
    @Inject(DOCUMENT) private readonly document: Document,
  ) {}

  public async start(): Promise<void> {
    this.bridge.settings.onChanged((settings: OrbitSettings): void => {
      this.accept(settings);
    });
    this.accept(await this.bridge.settings.get());
  }

  public async update(update: SettingsUpdate): Promise<void> {
    this.accept(await this.bridge.settings.update(update));
  }

  private accept(settings: OrbitSettings): void {
    this.current.set(settings);
    this.document.documentElement.dataset['colorScheme'] = settings.colorScheme;
  }
}
