import type { PopupContent } from '@shared/popups/popup-content';

/**
 * Builds a pop-up's content for the given sequence number.
 */
export type PopupContentBuilder = (sequence: number) => PopupContent;
