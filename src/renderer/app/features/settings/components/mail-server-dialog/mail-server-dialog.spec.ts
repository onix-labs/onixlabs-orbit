import type { DialogRef } from '@angular/cdk/dialog';
import type { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Badge } from '@pebble/components/badge/badge';
import { DialogHarness } from '@pebble/components/dialog-shell/testing/dialog-harness';
import { SelectHarness } from '@pebble/components/select/testing/select-harness';
import { SwitchHarness } from '@pebble/components/switch/testing/switch-harness';
import { TextFieldHarness } from '@pebble/components/text-field/testing/text-field-harness';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { AccountProvider } from '@shared/accounts/account-provider';
import { SignInOutcome } from '@shared/accounts/sign-in-outcome';
import type { SignInResult } from '@shared/accounts/sign-in-result';
import { ConnectionSecurity } from '@shared/mail/connection-security';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { MailServerDialog } from './mail-server-dialog';
import type { MailServerDialogData } from './mail-server-dialog-data';

describe('MailServerDialog', (): void => {
  let bridge: PreviewOrbitBridge;
  let loader: HarnessLoader;
  let ref: DialogRef<SignInResult, MailServerDialog>;

  beforeEach((): void => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    const fixture: ComponentFixture<Badge> = TestBed.createComponent(Badge);
    loader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    ref = TestBed.inject(PebbleDialog).open<SignInResult, MailServerDialogData, MailServerDialog>(MailServerDialog, {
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

  async function select(label: string): Promise<SelectHarness> {
    for (const candidate of await loader.getAllHarnesses(SelectHarness)) {
      if ((await candidate.getLabel()) === label) {
        return candidate;
      }
    }
    throw new Error(`No ${label} choice.`);
  }

  async function sleep(): Promise<void> {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
  }

  it('connects with the servers Orbit knows for the address, and closes with the result', async (): Promise<void> => {
    const closed: Promise<SignInResult | undefined> = firstValueFrom(ref.closed);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    await (await field('Email address')).setValue('ada@fastmail.com');
    await (await field('Password')).setValue('app-password');
    await dialog.clickAction('Connect');
    await expect(closed).resolves.toMatchObject({
      outcome: SignInOutcome.Added,
      account: { provider: AccountProvider.Imap, email: 'ada@fastmail.com' },
    });
    expect(bridge.accounts.lastMailServer?.settings).toMatchObject({
      imap: { host: 'imap.fastmail.com', port: 993, security: ConnectionSecurity.Tls },
      smtp: { host: 'smtp.fastmail.com', port: 465, security: ConnectionSecurity.Tls },
      allowsUnencrypted: false,
    });
  });

  it('stays open with the settings to check when the server refuses', async (): Promise<void> => {
    bridge.accounts.mailServerRefuses = true;
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    await (await field('Email address')).setValue('ada@example.com');
    await (await field('Password')).setValue('wrong');
    await dialog.clickAction('Connect');
    expect(await dialog.getBodyText()).toContain('refused');
    expect(await (await field('Incoming (IMAP) server')).getValue()).toBe('imap.example.com');
  });

  it('won’t send the password to an unencrypted server until the user insists, under a warning', async (): Promise<void> => {
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    await (await field('Email address')).setValue('ada@example.com');
    await (await field('Password')).setValue('secret');
    document.querySelector<HTMLButtonElement>('[data-testid="mail-server-edit"]')?.click();
    await sleep();
    await (await select('IMAP security')).choose(ConnectionSecurity.None);
    expect(await dialog.getBodyText()).toContain('anyone on it');
    await dialog.clickAction('Connect');
    expect(bridge.accounts.lastMailServer).toBeUndefined();
    expect(await dialog.getBodyText()).toContain('isn’t encrypted');
    await (await loader.getHarness(SwitchHarness)).toggle();
    const closed: Promise<SignInResult | undefined> = firstValueFrom(ref.closed);
    await dialog.clickAction('Connect');
    await expect(closed).resolves.toMatchObject({ outcome: SignInOutcome.Added });
    expect(bridge.accounts.lastMailServer?.settings?.allowsUnencrypted).toBe(true);
  });
});
