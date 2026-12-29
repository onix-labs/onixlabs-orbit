import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  Inject,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Notice } from '@pebble/components/notice/notice';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Intent } from '@pebble/core/intent';
import type { AccountId } from '@shared/accounts/account-id';
import { isAccountId } from '@shared/accounts/is-account-id';
import type { RemoteTodoList } from '@shared/todos/remote-todo-list';
import type { TodoLinkAccount } from '@shared/todos/todo-link-account';
import type { TodoLinkServiceInfo } from '@shared/todos/todo-link-service-info';
import { TodoSyncService } from '@shared/todos/todo-sync-service';
import * as z from 'zod';
import type { ZodSafeParseResult } from 'zod';

import type { ImportRemoteData } from '../../models/import-remote-data';
import type { TodosStore } from '../../services/todos-store';
import type { ImportRemoteControls } from './import-remote-controls';

/**
 * Brings a list in from Microsoft To Do or Apple Reminders: Orbit makes a new list, linked to it,
 * with every to-do. The way to start moving off Microsoft To Do before it closes.
 */
@Component({
  selector: 'app-import-remote-dialog',
  imports: [ReactiveFormsModule, Button, DialogShell, Notice, Select],
  templateUrl: './import-remote-dialog.html',
  styleUrl: './import-remote-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportRemoteDialog {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly danger: Intent = Intent.Danger;
  protected readonly form: FormGroup<ImportRemoteControls>;
  protected readonly services: WritableSignal<ReadonlyArray<TodoLinkServiceInfo>> = signal<
    ReadonlyArray<TodoLinkServiceInfo>
  >([]);
  protected readonly remoteLists: WritableSignal<ReadonlyArray<RemoteTodoList>> = signal<ReadonlyArray<RemoteTodoList>>(
    [],
  );
  protected readonly chosen: WritableSignal<TodoSyncService | undefined> = signal<TodoSyncService | undefined>(
    undefined,
  );
  protected readonly isBusy: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly error: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly chosenService: Signal<TodoLinkServiceInfo | undefined> = computed<TodoLinkServiceInfo | undefined>(
    (): TodoLinkServiceInfo | undefined =>
      this.services().find((info: TodoLinkServiceInfo): boolean => info.service === this.chosen()),
  );
  protected readonly serviceOptions: Signal<ReadonlyArray<SelectOption>> = computed<ReadonlyArray<SelectOption>>(
    (): ReadonlyArray<SelectOption> =>
      this.services().map((info: TodoLinkServiceInfo): SelectOption => ({
        value: info.service,
        label: `${info.label}${info.isExperimental ? ' (experimental)' : ''}`,
        disabled: !info.isAvailable,
      })),
  );
  protected readonly accountOptions: Signal<ReadonlyArray<SelectOption>> = computed<ReadonlyArray<SelectOption>>(
    (): ReadonlyArray<SelectOption> =>
      (this.chosenService()?.accounts ?? []).map((account: TodoLinkAccount): SelectOption => ({
        value: account.id,
        label: account.email,
      })),
  );
  protected readonly remoteOptions: Signal<ReadonlyArray<SelectOption>> = computed<ReadonlyArray<SelectOption>>(
    (): ReadonlyArray<SelectOption> =>
      this.remoteLists().map((remote: RemoteTodoList): SelectOption => ({ value: remote.id, label: remote.name })),
  );

  private readonly store: TodosStore;

  public constructor(
    @Inject(DIALOG_DATA) data: ImportRemoteData,
    formBuilder: NonNullableFormBuilder,
    private readonly dialogRef: DialogRef<boolean>,
  ) {
    this.store = data.store;
    this.form = formBuilder.group<ImportRemoteControls>({
      service: formBuilder.control<string>(''),
      accountId: formBuilder.control<string>(''),
      remoteListId: formBuilder.control<string>(''),
    });
    void this.run(async (): Promise<void> => {
      this.services.set(await this.store.linkServices());
    });
  }

  protected async chooseService(service: string): Promise<void> {
    this.chosen.set(this.serviceOf(service));
    this.form.controls.accountId.setValue(this.chosenService()?.accounts[0]?.id ?? '');
    await this.loadRemoteLists();
  }

  protected async chooseAccount(): Promise<void> {
    await this.loadRemoteLists();
  }

  protected async import(): Promise<void> {
    const service: TodoSyncService | undefined = this.chosen();
    const remoteListId: string = this.form.controls.remoteListId.value;
    if (service === undefined || remoteListId === '') {
      return;
    }
    await this.run(async (): Promise<void> => {
      await this.store.importRemote(service, this.accountOf(), remoteListId);
      this.dialogRef.close(true);
    });
  }

  protected close(): void {
    this.dialogRef.close(false);
  }

  private async loadRemoteLists(): Promise<void> {
    const info: TodoLinkServiceInfo | undefined = this.chosenService();
    const service: TodoSyncService | undefined = this.chosen();
    this.remoteLists.set([]);
    if (info?.isAvailable !== true || service === undefined || (info.needsAccount && this.accountOf() === undefined)) {
      return;
    }
    await this.run(async (): Promise<void> => {
      const lists: ReadonlyArray<RemoteTodoList> = await this.store.remoteLists(service, this.accountOf());
      this.remoteLists.set(lists);
      this.form.controls.remoteListId.setValue(lists[0]?.id ?? '');
    });
  }

  private async run(work: () => Promise<void>): Promise<void> {
    this.isBusy.set(true);
    this.error.set(undefined);
    try {
      await work();
    } catch {
      this.error.set('Orbit couldn’t reach the service. Check you are signed in and try again.');
    } finally {
      this.isBusy.set(false);
    }
  }

  private serviceOf(value: string): TodoSyncService | undefined {
    const parsed: ZodSafeParseResult<TodoSyncService> = z.enum(TodoSyncService).safeParse(value);
    return parsed.success ? parsed.data : undefined;
  }

  private accountOf(): AccountId | undefined {
    const value: string = this.form.controls.accountId.value;
    return isAccountId(value) ? value : undefined;
  }
}
