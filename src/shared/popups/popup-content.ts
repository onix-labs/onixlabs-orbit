import type { DialogPopupContent } from './dialog-popup-content';
import type { MenuPopupContent } from './menu-popup-content';
import type { NoticePopupContent } from './notice-popup-content';
import type { StatusPopupContent } from './status-popup-content';
import type { SuggestionsPopupContent } from './suggestions-popup-content';

/**
 * What a pop-up window shows. `sequence` tells its size reports and answers apart from those of an
 * earlier content.
 */
export type PopupContent =
  MenuPopupContent | DialogPopupContent | SuggestionsPopupContent | NoticePopupContent | StatusPopupContent;
