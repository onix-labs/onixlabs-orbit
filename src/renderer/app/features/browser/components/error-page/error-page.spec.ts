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

  it('says a site has no secure connection, and carries on over plain http only when asked', async (): Promise<void> => {
    const fixture: ComponentFixture<ErrorPage> = await render(PageErrorKind.NotSecure);
    expect(queryByTestId(fixture, 'error-page')?.textContent).toContain(
      'nowhere.example doesn’t offer a secure connection',
    );
    let proceeded: number = 0;
    fixture.componentInstance.proceed.subscribe((): void => {
      proceeded++;
    });
    expect(proceeded).toBe(0);
    queryByTestId(fixture, 'error-proceed-insecure')?.click();
    expect(proceeded).toBe(1);
  });

  it('offers no way to plain http for other errors', async (): Promise<void> => {
    const fixture: ComponentFixture<ErrorPage> = await render(PageErrorKind.Unreachable);
    expect(queryByTestId(fixture, 'error-proceed-insecure')).toBeUndefined();
  });

  describe('a certificate error', (): void => {
    async function renderCertificate(canProceed: boolean): Promise<ComponentFixture<ErrorPage>> {
      const fixture: ComponentFixture<ErrorPage> = TestBed.createComponent(ErrorPage);
      fixture.componentRef.setInput('error', {
        kind: PageErrorKind.Certificate,
        code: -202,
        description: 'ERR_CERT_AUTHORITY_INVALID',
        url: 'https://router.home/',
        certificate: {
          error: 'net::ERR_CERT_AUTHORITY_INVALID',
          subject: 'router.home',
          issuer: 'Router Maker CA',
          validFrom: 1_700_000_000,
          validUntil: 1_900_000_000,
          fingerprint: 'sha256/AAAA',
          canProceed,
        },
      });
      await fixture.whenStable();
      return fixture;
    }

    it('shows the certificate when asked', async (): Promise<void> => {
      const fixture: ComponentFixture<ErrorPage> = await renderCertificate(true);
      expect(queryByTestId(fixture, 'error-certificate')).toBeUndefined();
      queryByTestId(fixture, 'error-show-certificate')?.click();
      await fixture.whenStable();
      const details: string = queryByTestId(fixture, 'error-certificate')?.textContent ?? '';
      expect(details).toContain('Router Maker CA');
      expect(details).toContain('sha256/AAAA');
      expect(details).toContain('net::ERR_CERT_AUTHORITY_INVALID');
    });

    it('offers to carry on where it may be passed', async (): Promise<void> => {
      const fixture: ComponentFixture<ErrorPage> = await renderCertificate(true);
      let proceeded: number = 0;
      fixture.componentInstance.proceed.subscribe((): void => {
        proceeded++;
      });
      expect(queryByTestId(fixture, 'error-proceed')?.textContent).toContain('Continue to router.home (unsafe)');
      queryByTestId(fixture, 'error-proceed')?.click();
      expect(proceeded).toBe(1);
    });

    it('offers no way on where it may not', async (): Promise<void> => {
      const fixture: ComponentFixture<ErrorPage> = await renderCertificate(false);
      expect(queryByTestId(fixture, 'error-proceed')).toBeUndefined();
      expect(queryByTestId(fixture, 'error-page')?.textContent).toContain('won’t open it');
    });
  });

  it('offers no way past a certificate error', async (): Promise<void> => {
    const fixture: ComponentFixture<ErrorPage> = await render(PageErrorKind.Certificate);
    expect(queryByTestId(fixture, 'error-page')?.textContent).toContain('isn’t private');
    expect(queryByTestId(fixture, 'error-retry')).toBeUndefined();
  });
});
