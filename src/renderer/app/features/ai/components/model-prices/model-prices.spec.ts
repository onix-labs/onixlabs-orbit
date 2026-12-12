import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { ModelPriceInfo } from '@shared/ai/model-price-info';
import { ModelPriceSource } from '@shared/ai/model-price-source';
import type { SetModelPriceRequest } from '@shared/ai/set-model-price-request';
import { describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { ModelPrices } from './model-prices';

const prices: ReadonlyArray<ModelPriceInfo> = [
  {
    model: 'claude-opus-5-5',
    inputPerMillion: 4,
    outputPerMillion: 20,
    source: ModelPriceSource.Listed,
    checkedOn: '2026-11',
  },
  {
    model: 'grok-4.7',
    inputPerMillion: undefined,
    outputPerMillion: undefined,
    source: ModelPriceSource.Unknown,
    checkedOn: undefined,
  },
];

function type(fixture: ComponentFixture<ModelPrices>, testId: string, value: string): void {
  const field: HTMLInputElement | null | undefined = queryByTestId(fixture, testId)?.querySelector('input');
  if (field === null || field === undefined) {
    throw new Error(`No ${testId}.`);
  }
  field.value = value;
  field.dispatchEvent(new Event('input'));
}

async function render(): Promise<ComponentFixture<ModelPrices>> {
  const fixture: ComponentFixture<ModelPrices> = TestBed.createComponent(ModelPrices);
  fixture.componentRef.setInput('prices', prices);
  await fixture.whenStable();
  return fixture;
}

describe('ModelPrices', (): void => {
  it('shows a price for every model, or that it is unknown', async (): Promise<void> => {
    const fixture: ComponentFixture<ModelPrices> = await render();

    expect(queryByTestId(fixture, 'model-price-claude-opus-5-5')?.textContent).toContain('$4.00 in');
    expect(queryByTestId(fixture, 'model-price-grok-4.7')?.textContent).toContain('Price unknown');
  });

  it('lets the user enter a price for a model Orbit does not know', async (): Promise<void> => {
    const fixture: ComponentFixture<ModelPrices> = await render();
    const set: Array<SetModelPriceRequest> = [];
    fixture.componentInstance.priceSet.subscribe((request: SetModelPriceRequest): void => {
      set.push(request);
    });

    queryByTestId(fixture, 'model-price-grok-4.7')
      ?.querySelector<HTMLButtonElement>('[data-testid="edit-price"]')
      ?.click();
    await fixture.whenStable();
    type(fixture, 'price-in', '3');
    type(fixture, 'price-out', '15');
    queryByTestId(fixture, 'save-price')?.click();
    await fixture.whenStable();

    expect(set).toEqual([{ model: 'grok-4.7', inputPerMillion: 3, outputPerMillion: 15 }]);
  });

  it('refuses a price that is not a number', async (): Promise<void> => {
    const fixture: ComponentFixture<ModelPrices> = await render();

    queryByTestId(fixture, 'edit-price')?.click();
    await fixture.whenStable();
    type(fixture, 'price-in', '-1');
    queryByTestId(fixture, 'save-price')?.click();
    await fixture.whenStable();

    expect(queryByTestId(fixture, 'price-error')?.textContent).toContain('zero or more');
  });
});
