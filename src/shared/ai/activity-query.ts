import type { OrbitPartName } from '../actions/orbit-part-name';
import type { ActivityDecision } from './activity-decision';

/**
 * Filters the activity log. `text` matches the action's name or input; empty matches everything.
 */
export interface ActivityQuery {
  readonly agent: OrbitPartName | undefined;
  readonly decision: ActivityDecision | undefined;
  readonly text: string;
  readonly limit: number;
}
