import type { ActivityDecision } from '@shared/ai/activity-decision';

/**
 * The gate's answer: whether the action may run, and how that was decided.
 */
export interface Authorisation {
  readonly allowed: boolean;
  readonly decision: ActivityDecision;
}
