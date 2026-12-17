import type { GraphRecipientDto } from './graph-recipient-dto';

/**
 * Graph's `messageRulePredicates`: the conditions (or exceptions) of an Outlook rule. Only those
 * Orbit edits are kept; the names of any others the rule uses are in {@link otherNames}.
 */
export interface GraphRulePredicatesDto {
  readonly fromAddresses: ReadonlyArray<GraphRecipientDto>;
  readonly sentToAddresses: ReadonlyArray<GraphRecipientDto>;
  readonly subjectContains: ReadonlyArray<string>;
  readonly hasAttachments: boolean;
  readonly otherNames: ReadonlyArray<string>;
}
