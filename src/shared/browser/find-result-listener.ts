import type { FindResult } from './find-result';

/**
 * Receives each find-in-page result.
 */
export type FindResultListener = (result: FindResult) => void;
