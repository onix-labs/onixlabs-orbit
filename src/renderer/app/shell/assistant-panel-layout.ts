import { computed, Injectable, type Signal } from '@angular/core';

import { SettingsState } from '../core/settings/settings-state';

/**
 * Whether the assistant's side panel shows, and how wide it is. Both are settings, so the panel
 * comes back as the user left it, in every window.
 */
@Injectable({ providedIn: 'root' })
export class AssistantPanelLayout {
  public readonly isShown: Signal<boolean>;
  public readonly width: Signal<number>;

  public constructor(private readonly settings: SettingsState) {
    this.isShown = computed<boolean>((): boolean => settings.settings().isAssistantPanelShown);
    this.width = computed<number>((): number => settings.settings().assistantPanelWidth);
  }

  public async open(): Promise<void> {
    if (!this.isShown()) {
      await this.settings.update({ isAssistantPanelShown: true });
    }
  }

  public async close(): Promise<void> {
    if (this.isShown()) {
      await this.settings.update({ isAssistantPanelShown: false });
    }
  }

  public async toggle(): Promise<void> {
    await this.settings.update({ isAssistantPanelShown: !this.isShown() });
  }

  /**
   * Keeps the panel's width.
   * @param width The width, in CSS pixels, within `AssistantPanelWidths`.
   */
  public async resize(width: number): Promise<void> {
    if (width !== this.width()) {
      await this.settings.update({ assistantPanelWidth: width });
    }
  }
}
