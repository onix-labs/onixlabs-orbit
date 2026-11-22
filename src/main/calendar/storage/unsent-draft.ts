import type { UnsentRecord } from './unsent-record';

/**
 * An {@link UnsentRecord} before the store numbers and dates it.
 */
export type UnsentDraft = Omit<UnsentRecord, 'id' | 'createdAt'>;
