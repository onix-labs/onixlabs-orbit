import type { ComponentFixture } from '@angular/core/testing';

/**
 * The element a test fixture's component is rendered into, typed.
 * @param fixture The fixture.
 * @returns Returns the host element.
 */
export function hostElement<TComponent>(fixture: ComponentFixture<TComponent>): HTMLElement {
  const element: unknown = fixture.nativeElement;
  if (!(element instanceof HTMLElement)) {
    throw new Error('The fixture has no host element.');
  }
  return element;
}
