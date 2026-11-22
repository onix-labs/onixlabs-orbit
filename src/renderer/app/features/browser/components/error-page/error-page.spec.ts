import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { PageErrorKind } from '@shared/browser/page-error-kind';
import { describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { ErrorPage } from './error-page';

describe('ErrorPage', (): void => {
  async function render(kind: PageErrorKind): Promise<ComponentFixture<ErrorPage>> {
    const fixture: ComponentFixture<ErrorPage> = TestBed.createComponent(ErrorPage);
    fixture.componentRef.setInput('error', {
      kind,
      code: -105,
      description: 'ERR_NAME_NOT_RESOLVED',
      url: 'https://nowhere.example/',
    });
    await fixture.whenStable();
    return fixture;
  }

  it('names the site it can’t find and offers to try again', async (): Promise<void> => {
    const fixture: ComponentFixture<ErrorPage> = await render(PageErrorKind.NotFound);
    expect(queryByTestId(fixture, 'error-page')?.textContent).toContain('Can’t find nowhere.example');
    expect(queryByTestId(fixture, 'error-retry')).toBeDefined();
  });

  it('says a crashed page stopped working and offers to reload it', async (): Promise<void> => {
    const fixture: ComponentFixture<ErrorPage> = await render(PageErrorKind.Crashed);
    expect(queryByTestId(fixture, 'error-page')?.textContent).toContain('This page stopped working');
    expect(queryByTestId(fixture, 'error-retry')?.textContent.trim()).toBe('Reload');
  });

  it('offers no way past a certificate error', async (): Promise<void> => {
    const fixture: ComponentFixture<ErrorPage> = await render(PageErrorKind.Certificate);
    expect(queryByTestId(fixture, 'error-page')?.textContent).toContain('isn’t private');
    expect(queryByTestId(fixture, 'error-retry')).toBeUndefined();
  });
});
