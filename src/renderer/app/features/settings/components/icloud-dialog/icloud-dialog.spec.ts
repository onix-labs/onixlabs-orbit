import type { DialogRef } from '@angular/cdk/dialog';
import type { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Badge } from '@pebble/components/badge/badge';
import { DialogHarness } from '@pebble/components/dialog-shell/testing/dialog-harness';
import { TextFieldHarness } from '@pebble/components/text-field/testing/text-field-harness';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { AccountProvider } from '@shared/accounts/account-provider';
import { SignInOutcome } from '@shared/accounts/sign-in-outcome';
import type { SignInResult } from '@shared/accounts/sign-in-result';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { ICloudDialog } from './icloud-dialog';
import type { AppleAccountDialogData } from './apple-account-dialog-data';

describe('ICloudDialog', (): void => {
  let bridge: PreviewOrbitBridge;
  let loader: HarnessLoader;
  let ref: DialogRef<SignInResult, ICloudDialog>;

  beforeEach((): void => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    const fixture: ComponentFixture<Badge> = TestBed.createComponent(Badge);
    loader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    ref = TestBed.inject(PebbleDialog).open<SignInResult, AppleAccountDialogData, ICloudDialog>(ICloudDialog, {
      data: {},
    });
  });

  afterEach((): void => {
    TestBed.inject(PebbleDialog).closeAll();
  });

  async function field(label: string): Promise<TextFieldHarness> {
    for (const candidate of await loader.getAllHarnesses(TextFieldHarness)) {
      if ((await candidate.getLabel()) === label) {
        return candidate;
      }
    }
    throw new Error(`No ${label} field.`);
  }

  it('explains app-specific passwords and opens Apple’s page in the browser', async (): Promise<void> => {
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    expect(await dialog.getHeading()).toBe('Connect iCloud');
    expect(await dialog.getBodyText()).toContain('App-Specific Passwords');
    document.querySelector<HTMLButtonElement>('[data-testid="open-apple-account"]')?.click();
    await dialog.getHeading();
    expect(bridge.openedLinks[0]).toBe('https://appleid.apple.com/account/manage');
  });

  it('refuses an Apple Account password before it leaves the window', async (): Promise<void> => {
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    await (await field('Apple Account email')).setValue('matthew@icloud.com');
    await (await field('App-specific password')).setValue('MyRealPassword1!');
    await dialog.clickAction('Connect');
    expect(await dialog.getBodyText()).toContain('16 letters');
    expect(await bridge.accounts.list()).toHaveLength(1);
  });

  it('stays open, saying why, when iCloud refuses the password', async (): Promise<void> => {
    bridge.accounts.iCloudRefuses = true;
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    await (await field('Apple Account email')).setValue('matthew@icloud.com');
    await (await field('App-specific password')).setValue('abcd-efgh-ijkl-mnop');
    await dialog.clickAction('Connect');
    expect(await dialog.getBodyText()).toContain('iCloud refused');
  });

  it('connects the account and closes with the result', async (): Promise<void> => {
    const closed: Promise<SignInResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    await (await field('Apple Account email')).setValue('matthew@icloud.com');
    await (await field('App-specific password')).setValue('abcd efgh ijkl mnop');
    await dialog.clickAction('Connect');
    await expect(closed).resolves.toMatchObject({
      outcome: SignInOutcome.Added,
      account: { provider: AccountProvider.ICloud, email: 'matthew@icloud.com' },
    });
  });
});
