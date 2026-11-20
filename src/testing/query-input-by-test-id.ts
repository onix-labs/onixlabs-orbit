import type { ComponentFixture } from '@angular/core/testing';

import { queryByTestId } from './query-by-test-id';

/**
 * Finds the input with a `data-testid` inside a fixture.
 * @param fixture The fixture.
 * @param testId The test id.
 * @returns Returns the input, or `undefined` when there is none.
 */
export function queryInputByTestId<TComponent>(
  fixture: ComponentFixture<TComponent>,
  testId: string,
): HTMLInputElement | undefined {
  const element: HTMLElement | undefined = queryByTestId(fixture, testId);
  return element instanceof HTMLInputElement ? element : undefined;
}
