import { ChangeDetectionStrategy, Component, input, type InputSignal } from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Notice } from '@pebble/components/notice/notice';
import type { DialogButton } from '@shared/popups/dialog-button';
import { DialogButtonRole } from '@shared/popups/dialog-button-role';
import type { NoticePopupContent } from '@shared/popups/notice-popup-content';

import { PopupSession } from '../../services/popup-session';

/**
 * A brief notice over the page, drawn with Pebble's notice.
 */
@Component({
  selector: 'app-popup-notice',
  imports: [Notice, Button],
  templateUrl: './popup-notice.html',
  styleUrl: './popup-notice.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopupNotice {
  public readonly content: InputSignal<NoticePopupContent> = input.required<NoticePopupContent>();

  protected readonly small: ButtonSize = ButtonSize.Small;

  public constructor(private readonly session: PopupSession) {}

  protected variantOf(button: DialogButton): ButtonVariant {
    return button.role === DialogButtonRole.Primary ? ButtonVariant.Primary : ButtonVariant.Secondary;
  }

  protected choose(button: DialogButton): void {
    this.session.choose(button.id);
  }
}
