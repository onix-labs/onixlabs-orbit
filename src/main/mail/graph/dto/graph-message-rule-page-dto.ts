import type { GraphMessageRuleDto } from './graph-message-rule-dto';

/**
 * A page of an inbox's rules.
 */
export interface GraphMessageRulePageDto {
  readonly value: ReadonlyArray<GraphMessageRuleDto>;
}
