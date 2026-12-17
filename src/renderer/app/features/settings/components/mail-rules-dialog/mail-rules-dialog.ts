import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  Inject,
  type OnInit,
  PendingTasks,
  signal,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Checkbox } from '@pebble/components/checkbox/checkbox';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Notice } from '@pebble/components/notice/notice';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Switch } from '@pebble/components/switch/switch';
import { TextField } from '@pebble/components/text-field/text-field';
import { Intent } from '@pebble/core/intent';
import { isMailFolderId } from '@shared/mail/is-mail-folder-id';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import { checkMailRule } from '@shared/mail/mailbox-settings/check-mail-rule';
import type { MailRule } from '@shared/mail/mailbox-settings/mail-rule';
import type { MailRuleDraft } from '@shared/mail/mailbox-settings/mail-rule-draft';
import type { MailRuleFeatures } from '@shared/mail/mailbox-settings/mail-rule-features';
import type { MailRulesLoad } from '@shared/mail/mailbox-settings/mail-rules-load';
import { MailboxSettingsOutcome } from '@shared/mail/mailbox-settings/mailbox-settings-outcome';
import type { MailboxSettingsResult } from '@shared/mail/mailbox-settings/mailbox-settings-result';
import { MailboxSettingsStatus } from '@shared/mail/mailbox-settings/mailbox-settings-status';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import type { MailboxDialogData } from '../auto-reply-dialog/mailbox-dialog-data';
import { MailboxDialogResult } from '../auto-reply-dialog/mailbox-dialog-result';
import { serviceNameOf } from '../auto-reply-dialog/service-name-of';
import { describeMailRule } from './describe-mail-rule';
import type { MailRuleFormControls } from './mail-rule-form-controls';

/** Folders a rule can move mail to; Gmail's All Mail, sent and drafts aren't places to file. */
const fileable: ReadonlySet<MailFolderRole> = new Set<MailFolderRole>([
  MailFolderRole.Archive,
  MailFolderRole.Junk,
  MailFolderRole.Other,
]);

/**
 * An account's rules as its service keeps them (Outlook's rules, Gmail's filters): listed, turned
 * on or off, added, changed and deleted. Rules using what Orbit doesn't edit are shown read-only.
 */
@Component({
  selector: 'app-mail-rules-dialog',
  imports: [ReactiveFormsModule, Button, Checkbox, DialogShell, Notice, Select, Switch, TextField],
  templateUrl: './mail-rules-dialog.html',
  styleUrl: './mail-rules-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MailRulesDialog implements OnInit {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly heading: string;
  protected readonly serviceName: string;
  protected readonly load: WritableSignal<MailRulesLoad | undefined> = signal<MailRulesLoad | undefined>(undefined);
  protected readonly folders: WritableSignal<ReadonlyArray<MailFolder>> = signal<ReadonlyArray<MailFolder>>([]);
  protected readonly failure: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly isBusy: WritableSignal<boolean> = signal<boolean>(false);
  /** Whether the editor shows, and the rule in it; none while adding one. */
  protected readonly isEditing: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly editingRule: WritableSignal<MailRule | undefined> = signal<MailRule | undefined>(undefined);
  protected readonly confirmingDelete: WritableSignal<MailRule | undefined> = signal<MailRule | undefined>(undefined);
  protected readonly folderOptions: Signal<ReadonlyArray<SelectOption>> = computed<ReadonlyArray<SelectOption>>(
    (): ReadonlyArray<SelectOption> => [
      { value: '', label: 'Don’t move' },
      ...this.folders()
        .filter((folder: MailFolder): boolean => fileable.has(folder.role))
        .map((folder: MailFolder): SelectOption => ({ value: folder.id, label: folder.name })),
    ],
  );
  protected readonly labelOptions: Signal<ReadonlyArray<SelectOption>> = computed<ReadonlyArray<SelectOption>>(
    (): ReadonlyArray<SelectOption> => [{ value: '', label: 'No label' }, ...this.folderOptions().slice(1)],
  );
  protected readonly form: FormGroup<MailRuleFormControls>;

  public constructor(
    formBuilder: NonNullableFormBuilder,
    @Inject(DIALOG_DATA) private readonly data: MailboxDialogData,
    private readonly dialogRef: DialogRef<MailboxDialogResult>,
    private readonly bridge: OrbitBridge,
    private readonly pendingTasks: PendingTasks,
  ) {
    this.serviceName = serviceNameOf(data.provider);
    this.heading = `Rules for ${data.email}`;
    this.form = formBuilder.group<MailRuleFormControls>({
      name: formBuilder.control<string>(''),
      isEnabled: formBuilder.control<boolean>(true),
      from: formBuilder.control<string>(''),
      to: formBuilder.control<string>(''),
      subjectContains: formBuilder.control<string>(''),
      hasAttachment: formBuilder.control<boolean>(false),
      moveTo: formBuilder.control<string>(''),
      label: formBuilder.control<string>(''),
      markRead: formBuilder.control<boolean>(false),
      flag: formBuilder.control<boolean>(false),
      delete: formBuilder.control<boolean>(false),
      forwardTo: formBuilder.control<string>(''),
      stopProcessing: formBuilder.control<boolean>(false),
    });
  }

  public ngOnInit(): void {
    this.pendingTasks.run(async (): Promise<void> => this.read());
  }

  protected isReady(load: MailRulesLoad): boolean {
    return load.status === MailboxSettingsStatus.Ready;
  }

  protected needsPermission(load: MailRulesLoad): boolean {
    return load.status === MailboxSettingsStatus.NeedsPermission || load.needsPermissionToChange;
  }

  protected describe(rule: MailRule): string {
    return describeMailRule(rule, this.folders());
  }

  protected add(): void {
    this.form.reset();
    this.failure.set(undefined);
    this.editingRule.set(undefined);
    this.isEditing.set(true);
  }

  protected edit(rule: MailRule): void {
    this.failure.set(undefined);
    this.form.setValue({
      name: rule.name,
      isEnabled: rule.isEnabled,
      from: rule.conditions.from ?? '',
      to: rule.conditions.to ?? '',
      subjectContains: rule.conditions.subjectContains ?? '',
      hasAttachment: rule.conditions.hasAttachment,
      moveTo: rule.actions.moveToFolderId ?? '',
      label: rule.actions.labelId ?? '',
      markRead: rule.actions.markRead,
      flag: rule.actions.flag,
      delete: rule.actions.delete,
      forwardTo: rule.actions.forwardTo ?? '',
      stopProcessing: rule.actions.stopProcessing,
    });
    this.editingRule.set(rule);
    this.isEditing.set(true);
  }

  protected stopEditing(): void {
    this.isEditing.set(false);
    this.failure.set(undefined);
  }

  protected async save(): Promise<void> {
    const load: MailRulesLoad | undefined = this.load();
    if (load === undefined || this.isBusy()) {
      return;
    }
    const rule: MailRuleDraft = this.draftOf(load.features);
    const problem: string | undefined = checkMailRule(rule, load.features);
    this.failure.set(problem);
    if (problem !== undefined) {
      return;
    }
    const ruleId: MailRule['id'] | undefined = this.editingRule()?.id;
    await this.change(async (): Promise<MailboxSettingsResult> =>
      this.bridge.mail.mailboxSettings.saveRule({ accountId: this.data.accountId, ruleId, rule }),
    );
  }

  protected async setEnabled(rule: MailRule, isEnabled: boolean): Promise<void> {
    await this.change(async (): Promise<MailboxSettingsResult> =>
      this.bridge.mail.mailboxSettings.setRuleEnabled({ accountId: this.data.accountId, ruleId: rule.id, isEnabled }),
    );
  }

  protected askToDelete(rule: MailRule): void {
    this.confirmingDelete.set(rule);
  }

  protected keep(): void {
    this.confirmingDelete.set(undefined);
  }

  protected async delete(rule: MailRule): Promise<void> {
    this.confirmingDelete.set(undefined);
    await this.change(async (): Promise<MailboxSettingsResult> =>
      this.bridge.mail.mailboxSettings.deleteRule({ accountId: this.data.accountId, ruleId: rule.id }),
    );
  }

  protected reconnect(): void {
    this.dialogRef.close(MailboxDialogResult.Reconnect);
  }

  protected close(): void {
    this.dialogRef.close(MailboxDialogResult.Closed);
  }

  private async change(request: () => Promise<MailboxSettingsResult>): Promise<void> {
    this.isBusy.set(true);
    this.failure.set(undefined);
    try {
      const result: MailboxSettingsResult = await request();
      switch (result.outcome) {
        case MailboxSettingsOutcome.Saved:
          this.isEditing.set(false);
          await this.readRules();
          return;
        case MailboxSettingsOutcome.NeedsPermission:
          this.load.update((load: MailRulesLoad | undefined): MailRulesLoad | undefined =>
            load === undefined ? undefined : { ...load, needsPermissionToChange: true },
          );
          this.isEditing.set(false);
          return;
        case MailboxSettingsOutcome.Refused:
          this.failure.set(result.message ?? `${this.serviceName} refused the rule as written.`);
          await this.readRules();
          return;
        case MailboxSettingsOutcome.Failed:
          this.failure.set(`${this.serviceName} didn’t take the change. Try again in a moment.`);
          return;
      }
    } catch {
      this.failure.set('Orbit could not reach the service. Try again in a moment.');
    } finally {
      this.isBusy.set(false);
    }
  }

  private async read(): Promise<void> {
    try {
      const folders: ReadonlyArray<MailFolder> = await this.bridge.mail.listFolders();
      this.folders.set(folders.filter((folder: MailFolder): boolean => folder.accountId === this.data.accountId));
    } catch {
      // Rules show without folder names; a move shows as "a folder".
    }
    await this.readRules();
  }

  private async readRules(): Promise<void> {
    try {
      this.load.set(await this.bridge.mail.mailboxSettings.listRules({ accountId: this.data.accountId }));
    } catch {
      this.load.set({
        status: MailboxSettingsStatus.Failed,
        rules: [],
        features: { hasNames: false, canDisable: false, canStopProcessing: false, canFlag: false, canLabel: false },
        needsPermissionToChange: false,
      });
    }
  }

  private draftOf(features: MailRuleFeatures): MailRuleDraft {
    const value: MailRuleFormControls = this.form.controls;
    const text: (field: string) => string | undefined = (field: string): string | undefined =>
      field.trim() === '' ? undefined : field.trim().slice(0, 500);
    return {
      name: features.hasNames ? value.name.value.trim().slice(0, 500) : '',
      isEnabled: features.canDisable ? value.isEnabled.value : true,
      conditions: {
        from: text(value.from.value),
        to: text(value.to.value),
        subjectContains: text(value.subjectContains.value),
        hasAttachment: value.hasAttachment.value,
      },
      actions: {
        moveToFolderId: this.folderIdOf(value.moveTo.value),
        labelId: features.canLabel ? this.folderIdOf(value.label.value) : undefined,
        markRead: value.markRead.value,
        flag: features.canFlag && value.flag.value,
        delete: value.delete.value,
        forwardTo: text(value.forwardTo.value),
        stopProcessing: features.canStopProcessing && value.stopProcessing.value,
      },
    };
  }

  private folderIdOf(value: string): MailFolderId | undefined {
    return value !== '' && isMailFolderId(value) ? value : undefined;
  }
}
