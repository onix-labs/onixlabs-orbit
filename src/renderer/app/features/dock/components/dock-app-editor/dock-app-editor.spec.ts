import type { DialogRef } from '@angular/cdk/dialog';
import type { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Badge } from '@pebble/components/badge/badge';
import { DialogHarness } from '@pebble/components/dialog-shell/testing/dialog-harness';
import { SelectHarness } from '@pebble/components/select/testing/select-harness';
import { SwitchHarness } from '@pebble/components/switch/testing/switch-harness';
import { TextFieldHarness } from '@pebble/components/text-field/testing/text-field-harness';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import type { DockAppState } from '@shared/dock/dock-app-state';
import type { DockIconOptions } from '@shared/dock/dock-icon-options';
import { DockIconSource } from '@shared/dock/dock-icon-source';
import { DockUnreadSource } from '@shared/dock/dock-unread-source';
import { DockUserAgent } from '@shared/dock/dock-user-agent';
import type { UpdateDockAppRequest } from '@shared/dock/update-dock-app-request';
import { firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';

import { flushAsync } from '../../../../../../testing/flush-async';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { DockAppEditor } from './dock-app-editor';

const appIcon: string = 'data:image/png;base64,MTky';
const favicon: string = 'data:image/png;base64,MTY=';
const picture: string = 'data:image/png;base64,UElD';

describe('DockAppEditor', (): void => {
  let bridge: PreviewOrbitBridge;
  let loader: HarnessLoader;
  let app: DockAppState;
  let result: Promise<UpdateDockAppRequest | undefined>;

  async function open(options: DockIconOptions = {}, iconSource?: DockIconSource): Promise<void> {
    app = await bridge.dock.addApp({
      name: 'WhatsApp',
      homeUrl: 'https://web.whatsapp.com/',
      copyBrowserSignIn: false,
    });
    if (iconSource === DockIconSource.Chosen) {
      await bridge.dock.updateApp({ appId: app.id, iconSource, chosenIconUrl: picture });
      app = { ...app, iconSource, iconUrl: picture };
    }
    bridge.dock.setIconOptions(app.id, options);
    const ref: DialogRef<UpdateDockAppRequest, DockAppEditor> = TestBed.inject(PebbleDialog).open<
      UpdateDockAppRequest,
      DockAppState,
      DockAppEditor
    >(DockAppEditor, { data: app, label: 'Edit WhatsApp' });
    result = firstValueFrom(ref.closed);
    await flushAsync();
  }

  function byTestId(testId: string): HTMLElement {
    const element: Element | null = document.querySelector(`[data-testid="${testId}"]`);
    if (!(element instanceof HTMLElement)) {
      throw new Error(`Nothing has the test id ${testId}.`);
    }
    return element;
  }

  function radioIn(testId: string): HTMLInputElement {
    const input: Element | null = byTestId(testId).querySelector('input[type="radio"]');
    if (!(input instanceof HTMLInputElement)) {
      throw new Error(`${testId} has no radio.`);
    }
    return input;
  }

  function imageIn(testId: string): string | undefined {
    return byTestId(testId).querySelector('img')?.getAttribute('src') ?? undefined;
  }

  beforeEach((): void => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({
      providers: [{ provide: OrbitBridge, useValue: bridge }, provideRouter([])],
    });
    const fixture: ComponentFixture<Badge> = TestBed.createComponent(Badge);
    loader = TestbedHarnessEnvironment.documentRootLoader(fixture);
  });

  it('renames, mutes and changes the identity of an app', async (): Promise<void> => {
    await open();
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

  async function unreadSourceSelect(): Promise<SelectHarness> {
    const selects: Array<SelectHarness> = await (await loader.getHarness(DialogHarness)).getAllHarnesses(SelectHarness);
    for (const select of selects) {
      if ((await select.getLabel()).includes('Unread count from')) {
        return select;
      }
    }
    throw new Error('No unread count choice.');
  }

  it('offers the signals an app’s unread count can follow, starting on automatic', async (): Promise<void> => {
    await open();
    const select: SelectHarness = await unreadSourceSelect();
    expect(await select.getValue()).toBe(DockUnreadSource.Automatic);
    expect(await select.getOptionLabels()).toEqual([
      "Automatic (the site's title or badge, else its notifications)",
      'The page title',
      "The site's badge",
      'Notifications only',
      "Don't show a count",
    ]);
    expect(byTestId('dock-editor-unread-source').textContent).toContain('YouTube');
  });

  it('explains the chosen signal, and sends it when it changes', async (): Promise<void> => {
    await open();
    const select: SelectHarness = await unreadSourceSelect();
    await select.choose(DockUnreadSource.None);
    expect(byTestId('dock-editor-unread-source').textContent).toContain('mute it to stop them');
    await (await loader.getHarness(DialogHarness)).clickAction('Save');
    await expect(result).resolves.toMatchObject({ appId: app.id, unreadSource: DockUnreadSource.None });
  });

  it('sends nothing about the unread count when the choice is unchanged', async (): Promise<void> => {
    await open();
    await (await loader.getHarness(DialogHarness)).clickAction('Save');
    expect(await result).not.toHaveProperty('unreadSource');
  });

  it('closes with nothing when cancelled', async (): Promise<void> => {
    await open();
    await (await loader.getHarness(DialogHarness)).clickAction('Cancel');
    await expect(result).resolves.toBeUndefined();
  });

  it('shows the site’s app icon and favicon side by side, with the current choice selected', async (): Promise<void> => {
    await open({ appIcon, favicon });
    expect(bridge.dock.iconOptionRequests).toEqual([app.id]);
    expect(imageIn('dock-editor-icon-app-icon')).toBe(appIcon);
    expect(imageIn('dock-editor-icon-favicon')).toBe(favicon);
    expect(radioIn('dock-editor-icon-app-icon').checked).toBe(true);
    expect(radioIn('dock-editor-icon-favicon').checked).toBe(false);
    expect(radioIn('dock-editor-icon-chosen').disabled).toBe(true);
  });

  it('says when the site has no icon larger than its favicon', async (): Promise<void> => {
    await open({ favicon });
    expect(imageIn('dock-editor-icon-app-icon')).toBe(favicon);
    expect(byTestId('dock-editor-icon-app-icon').textContent).toContain('Same as favicon');
  });

  it('says where the site’s icons come from when it has offered none yet', async (): Promise<void> => {
    await open({});
    expect(byTestId('dock-editor-icons-none').textContent).toContain('opened a page on its own site');
  });

  it('sends the favicon when it is chosen', async (): Promise<void> => {
    await open({ appIcon, favicon });
    radioIn('dock-editor-icon-favicon').click();
    await (await loader.getHarness(DialogHarness)).clickAction('Save');
    await expect(result).resolves.toMatchObject({ appId: app.id, iconSource: DockIconSource.Favicon });
    expect(await result).not.toHaveProperty('chosenIconUrl');
  });

  it('sends nothing about the icon when the choice is unchanged', async (): Promise<void> => {
    await open({ appIcon, favicon }, DockIconSource.Chosen);
    expect(radioIn('dock-editor-icon-chosen').checked).toBe(true);
    expect(imageIn('dock-editor-icon-chosen')).toBe(picture);
    await (await loader.getHarness(DialogHarness)).clickAction('Save');
    expect(await result).not.toHaveProperty('iconSource');
  });

  it('goes from a chosen picture back to the site’s app icon', async (): Promise<void> => {
    await open({ appIcon, favicon }, DockIconSource.Chosen);
    radioIn('dock-editor-icon-app-icon').click();
    await (await loader.getHarness(DialogHarness)).clickAction('Save');
    await expect(result).resolves.toMatchObject({ iconSource: DockIconSource.AppIcon });
  });

  it('takes an image the user chooses as the app’s icon', async (): Promise<void> => {
    await open({ appIcon, favicon });
    const input: HTMLElement = byTestId('dock-editor-icon-file');
    if (!(input instanceof HTMLInputElement)) {
      throw new Error('The file input is missing.');
    }
    const file: File = new File([new Uint8Array([137, 80, 78, 71])], 'icon.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    await flushAsync();
    expect(radioIn('dock-editor-icon-chosen').checked).toBe(true);
    await (await loader.getHarness(DialogHarness)).clickAction('Save');
    await expect(result).resolves.toMatchObject({
      iconSource: DockIconSource.Chosen,
      chosenIconUrl: 'data:image/png;base64,iVBORw==',
    });
  });
});
