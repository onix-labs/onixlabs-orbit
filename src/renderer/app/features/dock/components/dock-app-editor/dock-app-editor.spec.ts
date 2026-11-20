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
import type { DockAppState } from '@shared/dock/dock-app-state';
import { DockUserAgent } from '@shared/dock/dock-user-agent';
import type { UpdateDockAppRequest } from '@shared/dock/update-dock-app-request';
import { firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';

import { PreviewDock } from '../../../../core/platform/preview-dock';
import { DockAppEditor } from './dock-app-editor';

describe('DockAppEditor', (): void => {
  let loader: HarnessLoader;
  let app: DockAppState;
  let result: Promise<UpdateDockAppRequest | undefined>;

  beforeEach(async (): Promise<void> => {
    app = await new PreviewDock().addApp({
      name: 'WhatsApp',
      homeUrl: 'https://web.whatsapp.com/',
      copyBrowserSignIn: false,
    });
    const fixture: ComponentFixture<Badge> = TestBed.createComponent(Badge);
    loader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const ref: DialogRef<UpdateDockAppRequest, DockAppEditor> = TestBed.inject(PebbleDialog).open<
      UpdateDockAppRequest,
      DockAppState,
      DockAppEditor
    >(DockAppEditor, { data: app, label: 'Edit WhatsApp' });
    result = firstValueFrom(ref.closed);
  });

  it('renames, mutes and changes the identity of an app', async (): Promise<void> => {
    const dialog: DialogHarness = await loader.getHarness(DialogHarness);
    const [name]: Array<TextFieldHarness> = await dialog.getAllHarnesses(TextFieldHarness);
    await name?.setValue('Family');
    await (await dialog.getHarness(SwitchHarness)).toggle();
    await (await dialog.getHarness(SelectHarness)).choose(DockUserAgent.Chrome);
    await dialog.clickAction('Save');
    await expect(result).resolves.toEqual({
      appId: app.id,
      name: 'Family',
      homeUrl: 'https://web.whatsapp.com/',
      userAgent: DockUserAgent.Chrome,
      isMuted: true,
    });
  });

  it('closes with nothing when cancelled', async (): Promise<void> => {
    await (await loader.getHarness(DialogHarness)).clickAction('Cancel');
    await expect(result).resolves.toBeUndefined();
  });
});
