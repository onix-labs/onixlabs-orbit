import { DOCUMENT } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Inject,
  type Signal,
} from '@angular/core';
import { PopupKind } from '@shared/popups/popup-kind';
import type { PopupContent } from '@shared/popups/popup-content';
import { popupShadowInset } from '@shared/popups/popup-shadow-inset';

import { PopupDialog } from '../../components/popup-dialog/popup-dialog';
import { PopupMenu } from '../../components/popup-menu/popup-menu';
import { PopupNotice } from '../../components/popup-notice/popup-notice';
import { PopupStatus } from '../../components/popup-status/popup-status';
import { PopupSuggestions } from '../../components/popup-suggestions/popup-suggestions';
import { PopupSession } from '../../services/popup-session';

/**
 * Draws one pop-up window's content and reports the size it needs. The main process fits the window
 * to that size and only then shows it, so a pop-up never appears at the wrong size.
 */
@Component({
  selector: 'app-popup-page',
  imports: [PopupMenu, PopupDialog, PopupSuggestions, PopupNotice, PopupStatus],
  templateUrl: './popup-page.html',
  styleUrl: './popup-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(keydown.escape)': 'dismiss()',
  },
})
export class PopupPage {
  protected readonly kinds: typeof PopupKind = PopupKind;
  protected readonly content: Signal<PopupContent | undefined>;

  public constructor(
    private readonly session: PopupSession,
    host: ElementRef<HTMLElement>,
    destroyRef: DestroyRef,
    @Inject(DOCUMENT) document: Document,
  ) {
    this.content = session.content;
    // The window is transparent; only the panel and its shadow are drawn.
    document.documentElement.classList.add('orbit-popup');
    // The window starts tiny, so the longest a pop-up may be comes from the screen, not the window:
    // about three quarters of it, so a long menu scrolls rather than running to the screen's foot.
    const available: number = document.defaultView?.screen.availHeight ?? 800;
    document.documentElement.style.setProperty(
      '--orbit-popup-max-height',
      `${String(Math.max(Math.round(available * 0.75), 200))}px`,
    );
    document.documentElement.style.setProperty('--orbit-popup-inset', `${String(popupShadowInset)}px`);
    const report: () => void = (): void => {
      const rectangle: DOMRect = host.nativeElement.getBoundingClientRect();
      session.reportSize(rectangle.width, rectangle.height);
    };
    const observer: ResizeObserver = new ResizeObserver(report);
    observer.observe(host.nativeElement);
    destroyRef.onDestroy((): void => {
      observer.disconnect();
    });
    // A new content of the same size would not trigger the observer, but still needs a report.
    afterRenderEffect((): void => {
      if (this.content() !== undefined) {
        report();
      }
    });
  }

  protected dismiss(): void {
    this.session.dismiss();
  }
}
