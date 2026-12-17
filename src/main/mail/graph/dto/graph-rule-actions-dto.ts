import type { GraphRecipientDto } from './graph-recipient-dto';

/**
 * Graph's `messageRuleActions`. Only those Orbit edits are kept; the names of any others the rule
 * uses are in {@link otherNames}.
 */
export interface GraphRuleActionsDto {
  readonly moveToFolder?: string | undefined;
  readonly markAsRead: boolean;
  readonly delete: boolean;
  readonly forwardTo: ReadonlyArray<GraphRecipientDto>;
  readonly stopProcessingRules: boolean;
  readonly otherNames: ReadonlyArray<string>;
}
