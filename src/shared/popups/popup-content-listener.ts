import type { PopupContent } from './popup-content';

/**
 * Receives what a pop-up window should show now; `undefined` once it is hidden.
 */
export type PopupContentListener = (content: PopupContent | undefined) => void;
