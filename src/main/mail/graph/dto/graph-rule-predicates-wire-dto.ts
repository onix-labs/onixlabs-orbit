import type { GraphRecipientDto } from './graph-recipient-dto';

/**
 * The conditions of an Outlook rule that Orbit edits, as Graph sends them.
 */
export interface GraphRulePredicatesWireDto {
  readonly fromAddresses?: ReadonlyArray<GraphRecipientDto> | null | undefined;
  readonly sentToAddresses?: ReadonlyArray<GraphRecipientDto> | null | undefined;
  readonly subjectContains?: ReadonlyArray<string> | null | undefined;
  readonly hasAttachments?: boolean | null | undefined;
}
