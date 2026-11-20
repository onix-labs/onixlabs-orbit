import { type HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { PebbleConfirm } from '../../services/pebble-confirm';
import { PebbleDialog } from '../../services/pebble-dialog';
import { Badge } from '../badge/badge';
import { DialogHarness } from '../dialog-shell/testing/dialog-harness';

describe('ConfirmDialog', (): void => {
  let loader: HarnessLoader;
  let confirm: PebbleConfirm;

  beforeEach((): void => {
    // Any fixture anchors the harness environment; the dialog itself is drawn in the overlay.
    const fixture: ComponentFixture<Badge> = TestBed.createComponent(Badge);
    loader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    confirm = TestBed.inject(PebbleConfirm);
  });

  afterEach((): void => {
    TestBed.inject(PebbleDialog).closeAll();
  });

  it('asks the question as a modal dialog named by its heading', async (): Promise<void> => {
    void confirm.ask({ heading: 'Delete this note?', message: 'It cannot be recovered.', confirmLabel: 'Delete' });
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    expect(await dialog.getHeading()).toBe('Delete this note?');
    expect(await dialog.getLabel()).toBe('Delete this note?');
    expect(await dialog.isModal()).toBe(true);
    expect(await dialog.getBodyText()).toContain('It cannot be recovered.');
    expect(await dialog.getActionLabels()).toEqual(['Cancel', 'Delete']);
  });

  it('answers true when confirmed', async (): Promise<void> => {
    const answer: Promise<boolean> = confirm.ask({ heading: 'Sign out?', message: 'You can sign in again later.' });
    await (await loader.getHarness(DialogHarness)).clickAction('OK');
    await expect(answer).resolves.toBe(true);
  });

  it('answers false when cancelled, closed or dismissed', async (): Promise<void> => {
    const cancelled: Promise<boolean> = confirm.ask({ heading: 'Sign out?', message: '…' });
    await (await loader.getHarness(DialogHarness)).clickAction('Cancel');
    await expect(cancelled).resolves.toBe(false);

    const closed: Promise<boolean> = confirm.ask({ heading: 'Sign out?', message: '…' });
    await (await loader.getHarness(DialogHarness)).close();
    await expect(closed).resolves.toBe(false);

    const dismissed: Promise<boolean> = confirm.ask({ heading: 'Sign out?', message: '…' });
    await (await loader.getHarness(DialogHarness)).pressEscape();
    await expect(dismissed).resolves.toBe(false);
  });
});
