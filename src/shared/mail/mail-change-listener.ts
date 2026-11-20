import type { MailChange } from './mail-change';

/**
 * Receives each {@link MailChange}.
 */
export type MailChangeListener = (change: MailChange) => void;
