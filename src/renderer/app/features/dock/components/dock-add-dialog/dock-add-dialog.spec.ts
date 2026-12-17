import type { DialogRef } from '@angular/cdk/dialog';
import type { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Badge } from '@pebble/components/badge/badge';
import { DialogHarness } from '@pebble/components/dialog-shell/testing/dialog-harness';
import { TextFieldHarness } from '@pebble/components/text-field/testing/text-field-harness';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import type { AddDockAppRequest } from '@shared/dock/add-dock-app-request';
import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';

import type { DockTabCandidate } from '../../services/dock-tab-candidate';
import { DockAddDialog } from './dock-add-dialog';
import type { DockAddDialogData } from './dock-add-dialog-data';

interface OpenedDialog {
  readonly loader: HarnessLoader;
  readonly result: Promise<AddDockAppRequest | undefined>;
}

function open(currentTab: DockTabCandidate | undefined): OpenedDialog {
  // Any fixture anchors the harness environment; the dialog itself is drawn in the overlay.
  const fixture: ComponentFixture<Badge> = TestBed.createComponent(Badge);
  const ref: DialogRef<AddDockAppRequest, DockAddDialog> = TestBed.inject(PebbleDialog).open<
    AddDockAppRequest,
    DockAddDialogData,
    DockAddDialog
  >(DockAddDialog, { data: { currentTab }, label: 'Add an app' });
  return { loader: TestbedHarnessEnvironment.documentRootLoader(fixture), result: firstValueFrom(ref.closed) };
}

function button(testId: string): HTMLElement {
  const element: Element | null = document.querySelector(`[data-testid="${testId}"]`);
  if (!(element instanceof HTMLElement)) {
    throw new Error(`No ${testId}.`);
  }
  return element;
}

describe('DockAddDialog', (): void => {
  it('docks a suggested site without the browser sign-in', async (): Promise<void> => {
    const { loader, result }: OpenedDialog = open(undefined);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    button('dock-suggestion-Notion').click();
    await dialog.clickAction('Add');
    await expect(result).resolves.toEqual({
      name: 'Notion',
      homeUrl: 'https://www.notion.so/',
      copyBrowserSignIn: false,
    });
  });

  it('docks the current tab signed in, with its icon', async (): Promise<void> => {
    const { loader, result }: OpenedDialog = open({
      name: 'Inbox',
      url: 'https://outlook.live.com/mail/',
      iconUrl: 'https://outlook.live.com/favicon.ico',
    });
    await (await loader.getHarness(DialogHarness)).clickAction('Add');
    await expect(result).resolves.toEqual({
      name: 'Inbox',
      homeUrl: 'https://outlook.live.com/mail/',
      copyBrowserSignIn: true,
      iconUrl: 'https://outlook.live.com/favicon.ico',
    });
  });

  it('leaves the tab’s icon behind when another address is typed over it', async (): Promise<void> => {
    const { loader, result }: OpenedDialog = open({
      name: 'Google',
      url: 'https://www.google.com/',
      iconUrl: 'https://www.google.com/favicon.ico',
    });
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    const [name, address]: Array<TextFieldHarness> = await dialog.getAllHarnesses(TextFieldHarness);
    await name?.setValue('Linear');
    await address?.setValue('linear.app');
    await dialog.clickAction('Add');
    const request: AddDockAppRequest | undefined = await result;
    expect(request).toMatchObject({ name: 'Linear', homeUrl: 'https://linear.app/' });
    expect(request?.iconUrl).toBeUndefined();
  });

  it('docks any address, adding https', async (): Promise<void> => {
    const { loader, result }: OpenedDialog = open(undefined);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    const [name, address]: Array<TextFieldHarness> = await dialog.getAllHarnesses(TextFieldHarness);
    await name?.setValue('Linear');
    await address?.setValue('linear.app');
    await dialog.clickAction('Add');
    await expect(result).resolves.toMatchObject({ name: 'Linear', homeUrl: 'https://linear.app/' });
  });

  it('refuses an address that is not a web page', async (): Promise<void> => {
    const { loader }: OpenedDialog = open(undefined);
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    const [, address]: Array<TextFieldHarness> = await dialog.getAllHarnesses(TextFieldHarness);
    await address?.setValue('file:///etc/passwd');
    await dialog.clickAction('Add');
    expect(await address?.getError()).toBe('Enter a web address, such as notion.so.');
  });
});
