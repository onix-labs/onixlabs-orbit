import type { PopupChoice } from '@shared/popups/popup-choice';

/**
 * Receives what the user did; `undefined` when the pop-up closed without a choice or was replaced.
 */
export type PopupChoiceHandler = (choice: PopupChoice | undefined) => void;
