import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ActionPolicy } from '@shared/ai/action-policy';
import type { ActionPolicyEntry } from '@shared/ai/action-policy-entry';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { RulesPage } from './rules-page';

describe('RulesPage', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<RulesPage>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(RulesPage);
    await fixture.whenStable();
    await fixture.whenStable();
  });

  function option(name: string, value: string): HTMLOptionElement | null | undefined {
    return queryByTestId(fixture, `rule-${name}`)?.querySelector(`option[value="${value}"]`);
  }

  it('never offers to let a send run without asking', (): void => {
    expect(option('mail.send-message', ActionPolicy.Allow)?.disabled).toBe(true);
    expect(option('todos.create-todo', ActionPolicy.Allow)?.disabled).toBe(false);
  });

  it('saves a rule', async (): Promise<void> => {
    const select: HTMLSelectElement | null | undefined = queryByTestId(
      fixture,
      'rule-todos.create-todo',
    )?.querySelector('select');
    if (select === null || select === undefined) {
      throw new Error('No rule picker.');
    }
    select.value = ActionPolicy.Allow;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    const entries: ReadonlyArray<ActionPolicyEntry> = await bridge.ai.listPolicies();
    expect(entries.find((entry: ActionPolicyEntry): boolean => entry.name === 'todos.create-todo')?.policy).toBe(
      ActionPolicy.Allow,
    );
  });
});
