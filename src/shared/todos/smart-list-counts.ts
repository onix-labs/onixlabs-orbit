import type { SmartListKind } from './smart-list-kind';

/**
 * How many to-dos each smart list holds.
 */
export type SmartListCounts = Readonly<Record<SmartListKind, number>>;
