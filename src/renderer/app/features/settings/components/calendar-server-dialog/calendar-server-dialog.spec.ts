import type { DialogRef } from '@angular/cdk/dialog';
import type { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Badge } from '@pebble/components/badge/badge';
import { DialogHarness } from '@pebble/components/dialog-shell/testing/dialog-harness';
import { SwitchHarness } from '@pebble/components/switch/testing/switch-harness';
import { TextFieldHarness } from '@pebble/components/text-field/testing/text-field-harness';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { AccountProvider } from '@shared/accounts/account-provider';
import { SignInOutcome } from '@shared/accounts/sign-in-outcome';
import type { SignInResult } from '@shared/accounts/sign-in-result';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { CalendarServerDialog } from './calendar-server-dialog';
import type { CalendarServerDialogData } from './calendar-server-dialog-data';

describe('CalendarServerDialog', (): void => {
  let bridge: PreviewOrbitBridge;
  let loader: HarnessLoader;
  let ref: DialogRef<SignInResult, CalendarServerDialog>;

  beforeEach((): void => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    const fixture: ComponentFixture<Badge> = TestBed.createComponent(Badge);
    loader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    ref = TestBed.inject(PebbleDialog).open<SignInResult, CalendarServerDialogData, CalendarServerDialog>(
      CalendarServerDialog,
      { data: {} },
    );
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

  it('connects with the server found from the email address, and closes with the result', async (): Promise<void> => {
    const closed: Promise<SignInResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    await (await field('Email address')).setValue('ada@example.com');
    await (await field('Password')).setValue('app-password');
    await dialog.clickAction('Connect');
    await expect(closed).resolves.toMatchObject({
      outcome: SignInOutcome.Added,
      account: { provider: AccountProvider.CalDav, email: 'ada@example.com' },
    });
    expect(bridge.accounts.lastCalDav).toMatchObject({
      serverUrl: undefined,
      username: undefined,
      allowsUnencrypted: false,
    });
  });

  it('stays open, saying why, when the server refuses the password', async (): Promise<void> => {
    bridge.accounts.calDavRefuses = true;
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    await (await field('Email address')).setValue('ada@example.com');
    await (await field('Password')).setValue('wrong');
    await (await field('Server address')).setValue('caldav.example.com');
    await dialog.clickAction('Connect');
    expect(await dialog.getBodyText()).toContain('refused');
    expect(bridge.accounts.lastCalDav?.serverUrl).toBe('caldav.example.com');
  });

  it('won’t send the password to an unencrypted server until the user insists, under a warning', async (): Promise<void> => {
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    await (await field('Email address')).setValue('ada@example.com');
    await (await field('Password')).setValue('secret');
    await (await field('Server address')).setValue('http://nas.local:5000/');
    expect(await dialog.getBodyText()).toContain('anyone on it');
    await dialog.clickAction('Connect');
    expect(bridge.accounts.lastCalDav).toBeUndefined();
    expect(await dialog.getBodyText()).toContain('isn’t encrypted');
    await (await loader.getHarness(SwitchHarness)).toggle();
    const closed: Promise<SignInResult | undefined> = firstValueFrom(ref.closed);
    await dialog.clickAction('Connect');
    await expect(closed).resolves.toMatchObject({ outcome: SignInOutcome.Added });
    expect(bridge.accounts.lastCalDav?.allowsUnencrypted).toBe(true);
  });

  it('asks before letting another host have the password, and carries on once the user agrees', async (): Promise<void> => {
    bridge.accounts.calDavRedirectsTo = 'https://caldav.provider.example';
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    await (await field('Email address')).setValue('ada@example.com');
    await (await field('Password')).setValue('secret');
    await dialog.clickAction('Connect');
    expect(await dialog.getBodyText()).toContain('sent Orbit on to caldav.provider.example');
    expect(bridge.accounts.lastCalDav?.trustedOrigin).toBeUndefined();

    const closed: Promise<SignInResult | undefined> = firstValueFrom(ref.closed);
    document.querySelector<HTMLButtonElement>('[data-testid="calendar-server-trust"]')?.click();
    await expect(closed).resolves.toMatchObject({ outcome: SignInOutcome.Added });
    expect(bridge.accounts.lastCalDav?.trustedOrigin).toBe('https://caldav.provider.example');
  });
});
