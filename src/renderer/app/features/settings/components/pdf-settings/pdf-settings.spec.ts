import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { PdfHandling } from '@shared/browser/pdf-handling';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { PdfSettings } from './pdf-settings';

describe('PdfSettings', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<PdfSettings>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(PdfSettings);
    await fixture.whenStable();
  });

  function select(): HTMLSelectElement {
    const element: HTMLSelectElement | null | undefined = queryByTestId(fixture, 'pdf-handling')?.querySelector(
      'select',
    );
    if (element === null || element === undefined) {
      throw new Error('No select.');
    }
    return element;
  }

  it('opens PDFs in Orbit to begin with', (): void => {
    expect(select().value).toBe(PdfHandling.Open);
  });

  it('keeps the choice to download them', async (): Promise<void> => {
    select().value = PdfHandling.Download;
    select().dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(bridge.browser.preferences.pdfs).toBe(PdfHandling.Download);
  });
});
