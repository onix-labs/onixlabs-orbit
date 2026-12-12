import type { BudgetUnit } from './budget-unit';

/**
 * The most agents may spend on work they do by themselves (waking on new mail, due to-dos, saved
 * notes and invitations). What the user asks for directly is never limited.
 */
export interface BackgroundBudget {
  readonly unit: BudgetUnit;
  /** The most per day; `undefined` for no daily limit. */
  readonly daily: number | undefined;
  /** The most per calendar month; `undefined` for no monthly limit. */
  readonly monthly: number | undefined;
}
