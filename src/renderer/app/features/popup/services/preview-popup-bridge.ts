import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { PopupChoice } from '@shared/popups/popup-choice';
import type { PopupContent } from '@shared/popups/popup-content';
import type { PopupContentListener } from '@shared/popups/popup-content-listener';
import type { PopupSize } from '@shared/popups/popup-size';

import { PopupBridge } from './popup-bridge';

/**
 * An in-memory {@link PopupBridge}: tests push content with `emit` and read what was answered.
 */
export class PreviewPopupBridge extends PopupBridge {
  public readonly sizes: Array<PopupSize> = [];
  public readonly choices: Array<PopupChoice> = [];

  private content: PopupContent | undefined = undefined;
  private readonly listeners: Set<PopupContentListener> = new Set<PopupContentListener>();

  public emit(content: PopupContent | undefined): void {
    this.content = content;
    for (const listener of this.listeners) {
      listener(content);
    }
  }

  public async getContent(): Promise<PopupContent | undefined> {
    return Promise.resolve(this.content);
  }

  public onContent(listener: PopupContentListener): Unsubscribe {
    this.listeners.add(listener);
    return (): void => {
      this.listeners.delete(listener);
    };
  }

  public async resize(size: PopupSize): Promise<void> {
    this.sizes.push(size);
    await Promise.resolve();
  }

  public async choose(choice: PopupChoice): Promise<void> {
    this.choices.push(choice);
    await Promise.resolve();
  }
}
