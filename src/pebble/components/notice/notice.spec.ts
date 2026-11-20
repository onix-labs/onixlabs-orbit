import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { Intent } from '../../core/intent';
import { Notice } from './notice';
import { NoticeHarness } from './testing/notice-harness';

describe('Notice', (): void => {
  let fixture: ComponentFixture<Notice>;
  let harness: NoticeHarness;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(Notice);
    harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, NoticeHarness);
  });

  it('is a polite status by default, and an alert for warnings and dangers', async (): Promise<void> => {
    expect(await harness.getRole()).toBe('status');
    fixture.componentRef.setInput('intent', Intent.Danger);
    expect(await harness.getRole()).toBe('alert');
  });

  it('shows its heading', async (): Promise<void> => {
    fixture.componentRef.setInput('heading', 'Offline');
    expect(await harness.getHeading()).toBe('Offline');
  });

  it('emits dismissed when dismissible and dismissed', async (): Promise<void> => {
    let dismissed: number = 0;
    fixture.componentInstance.dismissed.subscribe((): void => {
      dismissed += 1;
    });
    expect(await harness.isDismissible()).toBe(false);
    fixture.componentRef.setInput('dismissible', true);
    await harness.dismiss();
    expect(dismissed).toBe(1);
  });
});
