import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { PopupKind } from '@shared/popups/popup-kind';
import { describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { PopupStatus } from './popup-status';

describe('PopupStatus', (): void => {
  it('shows its text as a status', async (): Promise<void> => {
    const fixture: ComponentFixture<PopupStatus> = TestBed.createComponent(PopupStatus);
    fixture.componentRef.setInput('content', {
      kind: PopupKind.Status,
      sequence: 1,
      text: 'https://linked.example/',
    });
    await fixture.whenStable();
    const status: HTMLElement | undefined = queryByTestId(fixture, 'popup-status');
    expect(status?.textContent.trim()).toBe('https://linked.example/');
    expect(status?.getAttribute('role')).toBe('status');
  });
});
