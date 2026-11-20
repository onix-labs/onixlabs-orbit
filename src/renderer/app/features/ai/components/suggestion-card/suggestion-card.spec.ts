import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { Suggestion } from '@shared/ai/suggestion';
import { SuggestionStatus } from '@shared/ai/suggestion-status';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { PreviewAi } from '../../../../core/platform/preview-ai';
import { SuggestionCard } from './suggestion-card';

describe('SuggestionCard', (): void => {
  let fixture: ComponentFixture<SuggestionCard>;
  let suggestion: Suggestion;

  beforeEach(async (): Promise<void> => {
    const [first] = await new PreviewAi().listSuggestions({ includeClosed: false });
    if (first === undefined) {
      throw new Error('The preview has no suggestion.');
    }
    suggestion = first;
    fixture = TestBed.createComponent(SuggestionCard);
    fixture.componentRef.setInput('suggestion', suggestion);
    await fixture.whenStable();
  });

  it('shows the proposed action and its input, and offers accept and dismiss', (): void => {
    let accepted: number = 0;
    fixture.componentInstance.accepted.subscribe((): void => {
      accepted++;
    });
    const text: string = queryByTestId(fixture, `suggestion-${suggestion.id}`)?.textContent ?? '';
    expect(text).toContain('Add this to your calendar?');
    expect(text).toContain('calendar.add-event');
    expect(text).toContain('Call with Sam');
    queryByTestId(fixture, 'accept')?.click();
    expect(accepted).toBe(1);
  });

  it('shows how a closed one ended instead of the buttons', async (): Promise<void> => {
    fixture.componentRef.setInput('suggestion', {
      ...suggestion,
      status: SuggestionStatus.Dismissed,
      outcome: 'Dismissed.',
    });
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'accept')).toBeUndefined();
    expect(queryByTestId(fixture, 'suggestion-status')?.textContent).toContain('dismissed');
  });
});
