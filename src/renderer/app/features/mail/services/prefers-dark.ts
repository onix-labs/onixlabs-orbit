import { computed, DOCUMENT, Inject, Injectable, type Signal, signal, type WritableSignal } from '@angular/core';
import { ColorScheme } from '@shared/models/color-scheme';

import { SettingsState } from '../../../core/settings/settings-state';

/**
 * Whether Orbit shows in dark colours now: its own colour scheme setting, or the system's when it
 * follows the system, as either changes.
 */
@Injectable({ providedIn: 'root' })
export class PrefersDark {
  public readonly isDark: Signal<boolean>;
  private readonly isSystemDark: WritableSignal<boolean> = signal<boolean>(false);

  public constructor(@Inject(DOCUMENT) document: Document, settings: SettingsState) {
    this.isDark = computed<boolean>((): boolean => {
      switch (settings.colorScheme()) {
        case ColorScheme.Dark:
          return true;
        case ColorScheme.Light:
          return false;
        case ColorScheme.System:
          return this.isSystemDark();
      }
    });
    // Test documents may have no media queries; Orbit's windows always do.
    const view: Window | null = document.defaultView;
    const matchMedia: unknown = view === null ? undefined : Reflect.get(view, 'matchMedia');
    const query: unknown =
      typeof matchMedia === 'function' ? Reflect.apply(matchMedia, view, ['(prefers-color-scheme: dark)']) : undefined;
    if (query instanceof EventTarget) {
      this.isSystemDark.set(Reflect.get(query, 'matches') === true);
      query.addEventListener('change', (event: Event): void => {
        this.isSystemDark.set(Reflect.get(event, 'matches') === true);
      });
    }
  }
}
