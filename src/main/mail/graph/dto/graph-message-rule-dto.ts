import type { GraphRuleActionsDto } from './graph-rule-actions-dto';
import type { GraphRulePredicatesDto } from './graph-rule-predicates-dto';

/**
 * Graph's `messageRule`, one of an Outlook inbox's rules.
 */
export interface GraphMessageRuleDto {
  readonly id: string;
  readonly displayName?: string | null | undefined;
  readonly sequence?: number | null | undefined;
  readonly isEnabled?: boolean | null | undefined;
  /** Rules made by other apps that Outlook won't let anything change. */
  readonly isReadOnly?: boolean | null | undefined;
  readonly conditions: GraphRulePredicatesDto;
  readonly exceptions: GraphRulePredicatesDto;
  readonly actions: GraphRuleActionsDto;
}
