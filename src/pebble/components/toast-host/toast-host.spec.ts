import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../testing/host-element';

import { Intent } from '../../core/intent';
import { PebbleToasts } from '../../services/pebble-toasts';
import { ToastHostHarness } from './testing/toast-host-harness';
import { ToastHost } from './toast-host';

describe('ToastHost', (): void => {
  let fixture: ComponentFixture<ToastHost>;
  let toasts: PebbleToasts;
  let host: ToastHostHarness;

  beforeEach(async (): Promise<void> => {
    toasts = TestBed.inject(PebbleToasts);
    fixture = TestBed.createComponent(ToastHost);
    host = await TestbedHarnessEnvironment.harnessForFixture(fixture, ToastHostHarness);
  });

  afterEach((): void => {
    toasts.clear();
  });

  it('is a labelled region', (): void => {
    expect(hostElement(fixture).getAttribute('role')).toBe('region');
    expect(hostElement(fixture).getAttribute('aria-label')).toBe('Notifications');
  });

  it('shows each toast, announcing dangers at once', async (): Promise<void> => {
    toasts.show('Message sent', Intent.Success);
    toasts.show('Could not send', Intent.Danger);
    expect(await host.getMessages()).toEqual(['Message sent', 'Could not send']);
    expect(await host.getRoles()).toEqual(['status', 'alert']);
  });

  it('runs a toast action and dismisses toasts', async (): Promise<void> => {
    let undone: boolean = false;
    toasts.show('Note deleted', Intent.Neutral, {
      label: 'Undo',
      run: (): void => {
        undone = true;
      },
    });
    toasts.show('Saved');
    await host.runAction(0);
    expect(undone).toBe(true);
    expect(await host.getMessages()).toEqual(['Saved']);
    await host.dismiss(0);
    expect(await host.getMessages()).toEqual([]);
  });
});
