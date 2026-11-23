import type { OutboxNotice } from './outbox-notice';

/**
 * Receives each {@link OutboxNotice}.
 */
export type OutboxNoticeListener = (notice: OutboxNotice) => void;
