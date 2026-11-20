import { Injectable, type OnDestroy, signal, type Signal, type WritableSignal } from '@angular/core';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { DialogResult } from '@shared/popups/dialog-result';
import { PopupChoiceKind } from '@shared/popups/popup-choice-kind';
import type { PopupContent } from '@shared/popups/popup-content';

import { PopupBridge } from './popup-bridge';

/**
 * What this pop-up window is showing, and the ways to answer it. Every answer carries the content's
 * sequence, so a late click never answers the next pop-up.
 */
@Injectable()
export class PopupSession implements OnDestroy {
  private readonly current: WritableSignal<PopupContent | undefined> = signal<PopupContent | undefined>(undefined);
  private readonly unsubscribe: Unsubscribe;
  private hasPush: boolean = false;

  public readonly content: Signal<PopupContent | undefined> = this.current.asReadonly();

  public constructor(private readonly bridge: PopupBridge) {
    this.unsubscribe = bridge.onContent((content: PopupContent | undefined): void => {
      this.hasPush = true;
      this.current.set(content);
    });
    void this.load();
  }

  public ngOnDestroy(): void {
    this.unsubscribe();
  }

  public reportSize(width: number, height: number): void {
    const content: PopupContent | undefined = this.current();
    if (content !== undefined && width > 0 && height > 0) {
      void this.bridge.resize({ sequence: content.sequence, width, height });
    }
  }

  /**
   * Answers with a menu item, a suggestion (by its index) or a notice's button.
   * @param itemId What was chosen.
   */
  public choose(itemId: string): void {
    const content: PopupContent | undefined = this.current();
    if (content !== undefined) {
      void this.bridge.choose({ sequence: content.sequence, kind: PopupChoiceKind.Chosen, itemId });
    }
  }

  public submit(result: DialogResult): void {
    const content: PopupContent | undefined = this.current();
    if (content !== undefined) {
      void this.bridge.choose({ sequence: content.sequence, kind: PopupChoiceKind.Submitted, result });
    }
  }

  public dismiss(): void {
    const content: PopupContent | undefined = this.current();
    if (content !== undefined) {
      void this.bridge.choose({ sequence: content.sequence, kind: PopupChoiceKind.Dismissed });
    }
  }

  private async load(): Promise<void> {
    const content: PopupContent | undefined = await this.bridge.getContent();
    if (!this.hasPush) {
      this.current.set(content);
    }
  }
}
