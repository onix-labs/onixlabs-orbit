import * as z from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

import type { GraphMessageRuleDto } from './graph-message-rule-dto';
import type { GraphMessageRulePageDto } from './graph-message-rule-page-dto';
import type { GraphRecipientDto } from './graph-recipient-dto';
import type { GraphRuleActionsDto } from './graph-rule-actions-dto';
import type { GraphRuleActionsWireDto } from './graph-rule-actions-wire-dto';
import type { GraphRulePredicatesDto } from './graph-rule-predicates-dto';
import type { GraphRulePredicatesWireDto } from './graph-rule-predicates-wire-dto';
import { hasValue } from './has-value';

const recipient: ZodType<GraphRecipientDto> = z.object({
  emailAddress: z.object({ name: z.string().max(512).nullish(), address: z.string().max(512).nullish() }).nullish(),
});
const recipients: ZodType<ReadonlyArray<GraphRecipientDto>> = z.array(recipient).max(500);

const knownPredicates: ZodType<GraphRulePredicatesWireDto> = z.object({
  fromAddresses: recipients.nullish(),
  sentToAddresses: recipients.nullish(),
  subjectContains: z.array(z.string().max(1024)).max(500).nullish(),
  hasAttachments: z.boolean().nullish(),
});
const knownActions: ZodType<GraphRuleActionsWireDto> = z.object({
  moveToFolder: z.string().max(1024).nullish(),
  markAsRead: z.boolean().nullish(),
  delete: z.boolean().nullish(),
  forwardTo: recipients.nullish(),
  stopProcessingRules: z.boolean().nullish(),
});
const predicateNames: ReadonlySet<string> = new Set<string>([
  'fromAddresses',
  'sentToAddresses',
  'subjectContains',
  'hasAttachments',
]);
const actionNames: ReadonlySet<string> = new Set<string>([
  'moveToFolder',
  'markAsRead',
  'delete',
  'forwardTo',
  'stopProcessingRules',
]);

// The names of the conditions or actions a rule uses that Orbit doesn't edit, so it can say so.
function otherNamesIn(record: Readonly<Record<string, unknown>>, known: ReadonlySet<string>): ReadonlyArray<string> {
  return Object.keys(record).filter(
    (name: string): boolean => !known.has(name) && !name.startsWith('@') && hasValue(record[name]),
  );
}

const predicates: ZodType<GraphRulePredicatesDto> = z
  .record(z.string(), z.unknown())
  .nullish()
  .transform(
    (value: Readonly<Record<string, unknown>> | null | undefined, context: z.RefinementCtx): GraphRulePredicatesDto => {
      const record: Readonly<Record<string, unknown>> = value ?? {};
      const known: ZodSafeParseResult<GraphRulePredicatesWireDto> = knownPredicates.safeParse(record);
      if (!known.success) {
        context.addIssue({ code: 'custom', message: 'Not a rule’s conditions.' });
        return z.NEVER;
      }
      return {
        fromAddresses: known.data.fromAddresses ?? [],
        sentToAddresses: known.data.sentToAddresses ?? [],
        subjectContains: known.data.subjectContains ?? [],
        hasAttachments: known.data.hasAttachments === true,
        otherNames: otherNamesIn(record, predicateNames),
      };
    },
  );

const actions: ZodType<GraphRuleActionsDto> = z
  .record(z.string(), z.unknown())
  .nullish()
  .transform(
    (value: Readonly<Record<string, unknown>> | null | undefined, context: z.RefinementCtx): GraphRuleActionsDto => {
      const record: Readonly<Record<string, unknown>> = value ?? {};
      const known: ZodSafeParseResult<GraphRuleActionsWireDto> = knownActions.safeParse(record);
      if (!known.success) {
        context.addIssue({ code: 'custom', message: 'Not a rule’s actions.' });
        return z.NEVER;
      }
      return {
        moveToFolder: known.data.moveToFolder ?? undefined,
        markAsRead: known.data.markAsRead === true,
        delete: known.data.delete === true,
        forwardTo: known.data.forwardTo ?? [],
        stopProcessingRules: known.data.stopProcessingRules === true,
        otherNames: otherNamesIn(record, actionNames),
      };
    },
  );

const rule: ZodType<GraphMessageRuleDto> = z.object({
  id: z.string().min(1).max(1024),
  displayName: z.string().max(512).nullish(),
  sequence: z.number().nullish(),
  isEnabled: z.boolean().nullish(),
  isReadOnly: z.boolean().nullish(),
  conditions: predicates,
  exceptions: predicates,
  actions,
});

/**
 * Checks a {@link GraphMessageRulePageDto}.
 */
export const graphMessageRulePageSchema: ZodType<GraphMessageRulePageDto> = z.object({
  value: z.array(rule).max(1000),
});
