import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { PreviewTodos } from '../../../../core/platform/preview-todos';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { QuickAddBox } from './quick-add-box';

describe('QuickAddBox', (): void => {
  let fixture: ComponentFixture<QuickAddBox>;
  let input: HTMLInputElement;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(QuickAddBox);
    fixture.componentRef.setInput('lists', (await new PreviewTodos().getOverview()).lists);
    fixture.componentRef.setInput('today', '2026-11-20');
    await fixture.whenStable();
    const found: HTMLInputElement | null | undefined = queryByTestId(fixture, 'quick-add')?.querySelector('input');
    if (found === null || found === undefined) {
      throw new Error('Quick add is missing.');
    }
    input = found;
  });

  it('emits the line on Enter, trimmed, and empties itself', async (): Promise<void> => {
    const added: Array<string> = [];
    fixture.componentInstance.added.subscribe((text: string): void => {
      added.push(text);
    });
    input.value = '  Buy milk /shopping  ';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'quick-add-preview')?.textContent).toContain('In Shopping');

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();

    expect(added).toEqual(['Buy milk /shopping']);
    expect(input.value).toBe('');
  });

  it('adds nothing for an empty line', (): void => {
    const added: Array<string> = [];
    fixture.componentInstance.added.subscribe((text: string): void => {
      added.push(text);
    });
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(added).toEqual([]);
  });

  it('puts the cursor in the field when asked', (): void => {
    fixture.componentInstance.focus();
    expect(document.activeElement).toBe(input);
  });
});
