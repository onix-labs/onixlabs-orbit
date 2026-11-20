import type { DialogPopupContent } from './dialog-popup-content';

/**
 * What the main process asks a dialog to show; the pop-up host adds the kind and sequence.
 */
export type DialogRequest = Omit<DialogPopupContent, 'kind' | 'sequence'>;
