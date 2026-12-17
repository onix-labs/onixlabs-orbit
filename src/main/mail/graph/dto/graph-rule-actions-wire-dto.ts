import type { GraphRecipientDto } from './graph-recipient-dto';

/**
 * The actions of an Outlook rule that Orbit edits, as Graph sends them.
 */
export interface GraphRuleActionsWireDto {
  readonly moveToFolder?: string | null | undefined;
  readonly markAsRead?: boolean | null | undefined;
  readonly delete?: boolean | null | undefined;
  readonly forwardTo?: ReadonlyArray<GraphRecipientDto> | null | undefined;
  readonly stopProcessingRules?: boolean | null | undefined;
}
