import type { ComponentFixture } from '@angular/core/testing';

import { hostElement } from './host-element';

/**
 * Finds the element with a `data-testid` inside a fixture.
 * @param fixture The fixture.
 * @param testId The test id.
 * @returns Returns the element, or `undefined` when there is none.
 */
export function queryByTestId<TComponent>(
  fixture: ComponentFixture<TComponent>,
  testId: string,
): HTMLElement | undefined {
  const element: Element | null = hostElement(fixture).querySelector(`[data-testid="${testId}"]`);
  return element instanceof HTMLElement ? element : undefined;
}
