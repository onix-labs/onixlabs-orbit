import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { PageBounds } from '@shared/browser/page-bounds';
import { describe, expect, it } from 'vitest';

import { PageArea } from './page-area';

describe('PageArea', (): void => {
  it('reports where the page goes when it first renders', async (): Promise<void> => {
    const fixture: ComponentFixture<PageArea> = TestBed.createComponent(PageArea);
    const seen: Array<PageBounds> = [];
    fixture.componentInstance.boundsChange.subscribe((bounds: PageBounds): void => {
      seen.push(bounds);
    });
    await fixture.whenStable();
    expect(seen.at(-1)?.isVisible).toBe(true);
  });
});
