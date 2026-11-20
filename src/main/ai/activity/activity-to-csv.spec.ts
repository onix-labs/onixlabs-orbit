import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { ActivityDecision } from '@shared/ai/activity-decision';
import { ActivityOutcome } from '@shared/ai/activity-outcome';
import { describe, expect, it } from 'vitest';

import { activityToCsv } from './activity-to-csv';

describe('activityToCsv', (): void => {
  it('quotes commas and quotes, and defuses formulas', (): void => {
    const csv: string = activityToCsv([
      {
        id: 1,
        at: '2026-11-20T09:00:00.000Z',
        agent: OrbitPartName.Mail,
        conversationId: undefined,
        actionName: 'mail.send-message',
        inputSummary: '{"to":"a, b"}',
        decision: ActivityDecision.Denied,
        outcome: ActivityOutcome.NotRun,
        detail: '=HYPERLINK("x")',
      },
    ]);
    expect(csv.split('\n')[1]).toBe(
      '1,2026-11-20T09:00:00.000Z,mail,,mail.send-message,"{""to"":""a, b""}",denied,not-run,"\'=HYPERLINK(""x"")"',
    );
  });
});
