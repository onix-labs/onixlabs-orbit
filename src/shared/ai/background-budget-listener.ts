import type { BackgroundBudgetStatus } from './background-budget-status';

/**
 * Receives the background budget's status whenever agents spend against it or it changes.
 */
export type BackgroundBudgetListener = (status: BackgroundBudgetStatus) => void;
