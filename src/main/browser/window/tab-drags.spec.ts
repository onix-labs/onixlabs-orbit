import type { TabId } from '@shared/browser/tab-id';
import { isTabId } from '@shared/browser/is-tab-id';
import { describe, expect, it } from 'vitest';

import { TabDrags } from './tab-drags';

function tabIdOf(text: string): TabId {
  if (!isTabId(text)) {
    throw new Error(`${text} is not a tab id.`);
  }
  return text;
}

describe('TabDrags', (): void => {
  it('lets a drop move only the tab Orbit’s strip started dragging, once, and soon', (): void => {
    let time: number = 0;
    const drags: TabDrags = new TabDrags((): number => time);
    // A page's made-up drag data names a tab no strip dragged.
    expect(drags.finish(tabIdOf('tab-1'))).toBe(false);
    drags.started(tabIdOf('tab-2'));
    expect(drags.finish(tabIdOf('tab-3'))).toBe(false);
    drags.started(tabIdOf('tab-2'));
    expect(drags.finish(tabIdOf('tab-2'))).toBe(true);
    expect(drags.finish(tabIdOf('tab-2'))).toBe(false);
    drags.started(tabIdOf('tab-2'));
    time = 61_000;
    expect(drags.finish(tabIdOf('tab-2'))).toBe(false);
  });
});
