import { ActivityDecision } from '@shared/ai/activity-decision';

/**
 * How each decision reads in the activity log.
 */
export const decisionLabels: ReadonlyMap<ActivityDecision, string> = new Map<ActivityDecision, string>([
  [ActivityDecision.AllowedByPolicy, 'Allowed by your rules'],
  [ActivityDecision.ApprovedOnce, 'Approved'],
  [ActivityDecision.ApprovedForConversation, 'Approved for the conversation'],
  [ActivityDecision.Denied, 'Denied'],
  [ActivityDecision.TimedOut, 'No answer in time'],
  [ActivityDecision.Blocked, 'Blocked by your rules'],
  [ActivityDecision.Stopped, 'Stopped'],
  [ActivityDecision.Refused, 'Refused'],
]);
