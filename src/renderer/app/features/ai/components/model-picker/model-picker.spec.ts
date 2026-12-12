import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { ModelPicker } from './model-picker';

async function render(value: string): Promise<ComponentFixture<ModelPicker>> {
  const fixture: ComponentFixture<ModelPicker> = TestBed.createComponent(ModelPicker);
  fixture.componentRef.setInput('options', [
    { value: 'claude-opus-5-5', label: 'claude-opus-5-5 · $4.00 in · $20.00 out per million tokens' },
    { value: 'grok-4.7', label: 'grok-4.7 · Price unknown' },
  ]);
  fixture.componentRef.setInput('value', value);
  fixture.componentRef.setInput('agentModel', 'claude-opus-5-5');
  await fixture.whenStable();
  return fixture;
}

function select(fixture: ComponentFixture<ModelPicker>): HTMLSelectElement {
  const element: HTMLSelectElement | null | undefined = queryByTestId(fixture, 'model-picker')?.querySelector('select');
  if (element === null || element === undefined) {
    throw new Error('No model menu.');
  }
  return element;
}

describe('ModelPicker', (): void => {
  it('offers each model with its price, marking the agent’s default', async (): Promise<void> => {
    const fixture: ComponentFixture<ModelPicker> = await render('claude-opus-5-5');

    const labels: ReadonlyArray<string> = [...select(fixture).options].map((option: HTMLOptionElement): string =>
      option.textContent.trim(),
    );

    expect(labels).toContain("claude-opus-5-5 · $4.00 in · $20.00 out per million tokens (agent's default)");
    expect(labels).toContain('grok-4.7 · Price unknown');
  });

  it('reports the model the user picks', async (): Promise<void> => {
    const fixture: ComponentFixture<ModelPicker> = await render('claude-opus-5-5');
    const chosen: Array<string> = [];
    fixture.componentInstance.chosen.subscribe((model: string): void => {
      chosen.push(model);
    });

    select(fixture).value = 'grok-4.7';
    select(fixture).dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(chosen).toEqual(['grok-4.7']);
  });

  it('still shows a model the connection no longer lists', async (): Promise<void> => {
    const fixture: ComponentFixture<ModelPicker> = await render('claude-retired-4');

    expect(select(fixture).value).toBe('claude-retired-4');
  });
});
