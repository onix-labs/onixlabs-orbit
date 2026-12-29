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
import { Badge } from '@pebble/components/badge/badge';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Divider } from '@pebble/components/divider/divider';
import { Notice } from '@pebble/components/notice/notice';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { TextField } from '@pebble/components/text-field/text-field';
import { Intent } from '@pebble/core/intent';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import type { AccountId } from '@shared/accounts/account-id';
import { isAccountId } from '@shared/accounts/is-account-id';
import type { RemoteTodoList } from '@shared/todos/remote-todo-list';
import type { TodoLinkAccount } from '@shared/todos/todo-link-account';
import type { TodoLinkServiceInfo } from '@shared/todos/todo-link-service-info';
import type { TodoList } from '@shared/todos/todo-list';
import { TodoListColour } from '@shared/todos/todo-list-colour';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import type { TodoSyncResult } from '@shared/todos/todo-sync-result';
import { TodoSyncService } from '@shared/todos/todo-sync-service';
import * as z from 'zod';
import type { ZodSafeParseResult } from 'zod';

import type { ListSettingsData } from '../../models/list-settings-data';
import type { TodosStore } from '../../services/todos-store';
import { listIcons } from './list-icons';
import type { ListSettingsControls } from './list-settings-controls';

/**
 * A list's name, colour and icon, and its link: to one outside service at most. Linked, it shows
 * when it last synced, what is waiting to be sent, what stays in Orbit alone and any error, and
 * offers Sync now, Move and Unlink; unlinked, it offers the services that can be used here.
 */
@Component({
  selector: 'app-list-settings-dialog',
  imports: [ReactiveFormsModule, Badge, Button, DialogShell, Divider, Notice, Select, TextField],
  templateUrl: './list-settings-dialog.html',
  styleUrl: './list-settings-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListSettingsDialog {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly dangerButton: ButtonVariant = ButtonVariant.Danger;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly danger: Intent = Intent.Danger;
  protected readonly info: Intent = Intent.Info;
  protected readonly icons: ReadonlyArray<SelectOption> = listIcons;
  protected readonly colours: ReadonlyArray<SelectOption> = Object.values(TodoListColour).map(
    (colour: TodoListColour): SelectOption => ({
      value: colour,
      label: colour.charAt(0).toUpperCase() + colour.slice(1),
    }),
  );
  protected readonly form: FormGroup<ListSettingsControls>;
  protected readonly list: WritableSignal<TodoListSummary>;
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
      this.services().find((service: TodoLinkServiceInfo): boolean => service.service === this.chosen()),
  );
  protected readonly linkedLabel: Signal<string> = computed<string>((): string => {
    const service: TodoSyncService | undefined = this.list().link?.service;
    return (
      this.services().find((info: TodoLinkServiceInfo): boolean => info.service === service)?.label ?? service ?? ''
    );
  });
  protected readonly linkedLimits: Signal<string | undefined> = computed<string | undefined>((): string | undefined => {
    const service: TodoSyncService | undefined = this.list().link?.service;
    return this.services().find((info: TodoLinkServiceInfo): boolean => info.service === service)?.limits;
  });
  protected readonly lastSynced: Signal<string | undefined> = computed<string | undefined>((): string | undefined => {
    const at: string | undefined = this.list().link?.lastSyncedAt;
    return at === undefined
      ? undefined
      : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(Date.parse(at));
  });
  protected readonly waiting: Signal<string> = computed<string>((): string => {
    const count: number = this.list().link?.waiting ?? 0;
    if (count === 0) {
      return 'Nothing is waiting to be sent.';
    }
    return count === 1
      ? 'One changed to-do is waiting for the next sync.'
      : `${String(count)} changed to-dos are waiting for the next sync.`;
  });
  protected readonly serviceOptions: Signal<ReadonlyArray<SelectOption>> = computed<ReadonlyArray<SelectOption>>(
    (): ReadonlyArray<SelectOption> =>
      this.services()
        .filter((info: TodoLinkServiceInfo): boolean => info.service !== this.list().link?.service)
        .map((info: TodoLinkServiceInfo): SelectOption => ({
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
    (): ReadonlyArray<SelectOption> => [
      { value: '', label: `A new list called “${this.list().name}”` },
      ...this.remoteLists().map((remote: RemoteTodoList): SelectOption => ({ value: remote.id, label: remote.name })),
    ],
  );
  protected readonly isMicrosoft: Signal<boolean> = computed<boolean>(
    (): boolean =>
      this.chosen() === TodoSyncService.MicrosoftTodo || this.list().link?.service === TodoSyncService.MicrosoftTodo,
  );

  private readonly store: TodosStore;

  public constructor(
    @Inject(DIALOG_DATA) data: ListSettingsData,
    formBuilder: NonNullableFormBuilder,
    private readonly dialogRef: DialogRef<boolean>,
    private readonly confirm: PebbleConfirm,
    private readonly toasts: PebbleToasts,
  ) {
    this.store = data.store;
    this.list = signal<TodoListSummary>(data.list);
    this.form = formBuilder.group<ListSettingsControls>({
      name: formBuilder.control<string>(data.list.name),
      colour: formBuilder.control<string>(data.list.colour),
      icon: formBuilder.control<string>(data.list.icon),
      service: formBuilder.control<string>(''),
      accountId: formBuilder.control<string>(''),
      remoteListId: formBuilder.control<string>(''),
    });
    void this.loadServices();
  }

  protected async chooseService(service: string): Promise<void> {
    this.chosen.set(this.serviceOf(service));
    this.form.controls.accountId.setValue(this.chosenService()?.accounts[0]?.id ?? '');
    this.form.controls.remoteListId.setValue('');
    await this.loadRemoteLists();
  }

  protected async chooseAccount(): Promise<void> {
    await this.loadRemoteLists();
  }

  protected async save(): Promise<void> {
    const colour: ZodSafeParseResult<TodoListColour> = z
      .enum(TodoListColour)
      .safeParse(this.form.controls.colour.value);
    const name: string = this.form.controls.name.value.trim();
    await this.run(async (): Promise<void> => {
      await this.store.updateList({
        listId: this.list().id,
        name: name === '' ? undefined : name,
        colour: colour.success ? colour.data : undefined,
        icon: this.form.controls.icon.value,
      });
      this.dialogRef.close(true);
    });
  }

  /**
   * Deletes the list. A linked one is asked about twice: deleting it in Orbit, then whether to
   * delete the service's copy too, which is kept unless the user says otherwise.
   */
  protected async deleteList(): Promise<void> {
    const service: string = this.linkedLabel();
    const isLinked: boolean = this.list().link !== undefined;
    const isSure: boolean = await this.confirm.ask({
      heading: `Delete “${this.list().name}”?`,
      message: isLinked
        ? `Its to-dos are deleted from Orbit. ${service} keeps its own copy unless you choose to delete it there too.`
        : 'Its to-dos are deleted too. Export the list first to keep a copy.',
      confirmLabel: 'Delete list',
      destructive: true,
    });
    if (!isSure) {
      return;
    }
    const alsoAtService: boolean =
      isLinked &&
      (await this.confirm.ask({
        heading: `Delete it in ${service} too?`,
        message: `The list and every to-do in it are deleted in ${service} as well, on every device that uses it.`,
        confirmLabel: `Delete in ${service}`,
        cancelLabel: `Keep it in ${service}`,
        destructive: true,
      }));
    await this.run(async (): Promise<void> => {
      await this.store.deleteList(this.list().id, alsoAtService);
      this.dialogRef.close(true);
    });
  }

  protected async link(): Promise<void> {
    const service: TodoSyncService | undefined = this.chosen();
    if (service === undefined) {
      return;
    }
    await this.run(async (): Promise<void> => {
      const linked: TodoList = await this.store.link(
        this.list().id,
        service,
        this.accountOf(this.form.controls.accountId.value),
        this.form.controls.remoteListId.value || undefined,
      );
      this.refreshList();
      if (linked.link?.lastError === undefined) {
        this.toasts.show(`Linked to ${this.linkedLabel()}.`, Intent.Success);
      }
    });
  }

  protected async syncNow(): Promise<void> {
    await this.run(async (): Promise<void> => {
      const result: TodoSyncResult = await this.store.sync(this.list().id);
      this.refreshList();
      this.toasts.show(`Synced: ${String(result.pulled)} in, ${String(result.pushed)} out.`, Intent.Success);
    });
  }

  protected async move(): Promise<void> {
    const service: TodoSyncService | undefined = this.chosen();
    if (service === undefined) {
      return;
    }
    await this.run(async (): Promise<void> => {
      await this.store.move(this.list().id, service, this.accountOf(this.form.controls.accountId.value));
      this.refreshList();
      this.chosen.set(undefined);
      this.toasts.show(`Moved to ${this.linkedLabel()}.`, Intent.Success);
    });
  }

  protected async unlink(): Promise<void> {
    const isSure: boolean = await this.confirm.ask({
      heading: `Unlink from ${this.linkedLabel()}?`,
      message: 'Orbit keeps every to-do in this list, and the service keeps its copy. They stop syncing.',
      confirmLabel: 'Unlink',
    });
    if (isSure) {
      await this.run(async (): Promise<void> => {
        await this.store.unlink(this.list().id);
        this.refreshList();
      });
    }
  }

  protected close(): void {
    this.dialogRef.close(false);
  }

  private async loadServices(): Promise<void> {
    await this.run(async (): Promise<void> => {
      this.services.set(await this.store.linkServices());
    });
  }

  private async loadRemoteLists(): Promise<void> {
    const info: TodoLinkServiceInfo | undefined = this.chosenService();
    const service: TodoSyncService | undefined = this.chosen();
    this.remoteLists.set([]);
    if (info?.isAvailable !== true || service === undefined || this.list().link !== undefined) {
      return;
    }
    const accountId: AccountId | undefined = this.accountOf(this.form.controls.accountId.value);
    if (info.needsAccount && accountId === undefined) {
      return;
    }
    await this.run(async (): Promise<void> => {
      this.remoteLists.set(await this.store.remoteLists(service, accountId));
    });
  }

  private refreshList(): void {
    const fresh: TodoListSummary | undefined = this.store
      .lists()
      .find((candidate: TodoListSummary): boolean => candidate.id === this.list().id);
    if (fresh !== undefined) {
      this.list.set(fresh);
    }
  }

  private async run(work: () => Promise<void>): Promise<void> {
    this.isBusy.set(true);
    this.error.set(undefined);
    try {
      await work();
    } catch {
      this.refreshList();
      this.error.set(
        this.list().link?.lastError ?? 'Orbit couldn’t do that. Check the service is reachable and try again.',
      );
    } finally {
      this.isBusy.set(false);
    }
  }

  private serviceOf(value: string): TodoSyncService | undefined {
    const parsed: ZodSafeParseResult<TodoSyncService> = z.enum(TodoSyncService).safeParse(value);
    return parsed.success ? parsed.data : undefined;
  }

  private accountOf(value: string): AccountId | undefined {
    return isAccountId(value) ? value : undefined;
  }
}
