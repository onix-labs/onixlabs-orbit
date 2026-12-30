import type { DialogRef } from '@angular/cdk/dialog';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Intent } from '@pebble/core/intent';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import type { TabId } from '@shared/browser/tab-id';
import type { AddDockAppRequest } from '@shared/dock/add-dock-app-request';
import type { DockAppState } from '@shared/dock/dock-app-state';
import type { UpdateDockAppRequest } from '@shared/dock/update-dock-app-request';
import { firstValueFrom } from 'rxjs';

import { AppPath } from '../../../app-path';
import type { DockAddDialog } from '../components/dock-add-dialog/dock-add-dialog';
import type { DockAddDialogData } from '../components/dock-add-dialog/dock-add-dialog-data';
import type { DockAppEditor } from '../components/dock-app-editor/dock-app-editor';
import { DockStore } from './dock-store';
import type { DockTabCandidate } from './dock-tab-candidate';

/**
 * The dock's dialogs, shared by the side strip and the dock's pages: adding an app, editing one,
 * and the questions asked before signing one out or removing it. The dialogs (and the forms they
 * need) load the first time they open, so the shell's side strip stays light.
 */
@Injectable({ providedIn: 'root' })
export class DockDialogs {
  public constructor(
    private readonly dialogs: PebbleDialog,
    private readonly confirm: PebbleConfirm,
    private readonly toasts: PebbleToasts,
    private readonly store: DockStore,
    private readonly router: Router,
  ) {}

  /**
   * Asks which site to dock, docks it, and shows it. Web pages draw over everything, so the question
   * is asked on the apps page, where none is drawn; cancelling goes back to where the user was.
   * @param tabId The browser tab offered first, already filled in; the current one when left out.
   * @returns Returns the new app, or `undefined` when the user cancelled.
   */
  public async add(tabId?: TabId): Promise<DockAppState | undefined> {
    const tab: DockTabCandidate | undefined = await this.store.tabToDock(tabId);
    const appsUrl: string = `/${AppPath.Apps}`;
    const returnTo: string = this.router.url;
    if (returnTo !== appsUrl) {
      await this.router.navigateByUrl(appsUrl);
    }
    const { DockAddDialog: component } = await import('../components/dock-add-dialog/dock-add-dialog');
    const ref: DialogRef<AddDockAppRequest, DockAddDialog> = this.dialogs.open<
      AddDockAppRequest,
      DockAddDialogData,
      DockAddDialog
    >(component, { data: { tab }, label: 'Add an app', width: '36rem' });
    const request: AddDockAppRequest | undefined = await firstValueFrom(ref.closed);
    if (request === undefined) {
      if (returnTo !== appsUrl) {
        await this.router.navigateByUrl(returnTo);
      }
      return undefined;
    }
    const app: DockAppState = await this.store.add(request);
    this.toasts.show(`${app.name} is in the dock.`, Intent.Success);
    await this.store.show(app.id);
    return app;
  }

  /**
   * Edits an app's settings.
   * @param app The app.
   * @returns Returns `true` when the user saved a change.
   */
  public async edit(app: DockAppState): Promise<boolean> {
    const { DockAppEditor: component } = await import('../components/dock-app-editor/dock-app-editor');
    const ref: DialogRef<UpdateDockAppRequest, DockAppEditor> = this.dialogs.open<
      UpdateDockAppRequest,
      DockAppState,
      DockAppEditor
    >(component, { data: app, label: `Edit ${app.name}` });
    const request: UpdateDockAppRequest | undefined = await firstValueFrom(ref.closed);
    if (request === undefined) {
      return false;
    }
    await this.store.update(request);
    return true;
  }

  /** Signs an app out once the user confirms. */
  public async signOut(app: DockAppState): Promise<void> {
    const confirmed: boolean = await this.confirm.ask({
      heading: `Sign out of ${app.name}?`,
      message: "Its cookies and everything the site stored are cleared. The browser's sign-in is not affected.",
      confirmLabel: 'Sign out',
      destructive: true,
    });
    if (confirmed) {
      await this.store.signOut(app.id);
      this.toasts.show(`Signed out of ${app.name}.`);
    }
  }

  /** Removes an app once the user confirms. */
  public async remove(app: DockAppState): Promise<void> {
    const confirmed: boolean = await this.confirm.ask({
      heading: `Remove ${app.name}?`,
      message: 'It leaves the dock, and everything the site stored for it is deleted from this computer.',
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (confirmed) {
      await this.store.remove(app.id);
      this.toasts.show(`${app.name} was removed.`);
    }
  }
}
