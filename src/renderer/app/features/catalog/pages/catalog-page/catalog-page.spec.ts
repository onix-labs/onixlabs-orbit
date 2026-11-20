import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';

import { CatalogPage } from './catalog-page';

describe('CatalogPage', (): void => {
  let fixture: ComponentFixture<CatalogPage>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(CatalogPage);
    await fixture.whenStable();
  });

  it('shows every building block in the light and the dark palette', (): void => {
    const light: HTMLElement | undefined = queryByTestId(fixture, 'theme-light');
    const dark: HTMLElement | undefined = queryByTestId(fixture, 'theme-dark');
    expect(light?.querySelector('app-catalog-showcase')).not.toBeNull();
    expect(dark?.querySelector('app-catalog-showcase')).not.toBeNull();
  });

  it('gives each palette a heading', (): void => {
    const headings: Array<string> = Array.from(hostElement(fixture).querySelectorAll('h2')).map(
      (heading: Element): string => heading.textContent,
    );
    expect(headings).toEqual(expect.arrayContaining(['Light', 'Dark']));
  });
});
