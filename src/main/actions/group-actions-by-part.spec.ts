import { ActionEffect } from '@shared/actions/action-effect';
import type { ActionSummary } from '@shared/actions/action-summary';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { describe, expect, it } from 'vitest';

import { groupActionsByPart } from './group-actions-by-part';

function summary(name: string, part: OrbitPartName): ActionSummary {
  return { name, part, title: name, description: name, effect: ActionEffect.Read, inputSchema: {} };
}

describe('groupActionsByPart', (): void => {
  it('lists every part, in order, with its sorted action names', (): void => {
    const groups: ReadonlyMap<OrbitPartName, ReadonlyArray<string>> = groupActionsByPart([
      summary('mail.send-message', OrbitPartName.Mail),
      summary('browser.open-tab', OrbitPartName.Browser),
      summary('mail.list-messages', OrbitPartName.Mail),
    ]);
    expect([...groups.keys()]).toEqual([
      OrbitPartName.Browser,
      OrbitPartName.Mail,
      OrbitPartName.Calendar,
      OrbitPartName.Todos,
      OrbitPartName.Notes,
    ]);
    expect(groups.get(OrbitPartName.Mail)).toEqual(['mail.list-messages', 'mail.send-message']);
    expect(groups.get(OrbitPartName.Notes)).toEqual([]);
  });
});
