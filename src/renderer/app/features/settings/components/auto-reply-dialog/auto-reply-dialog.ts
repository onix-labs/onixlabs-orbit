import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  Inject,
  type OnInit,
  PendingTasks,
  signal,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Notice } from '@pebble/components/notice/notice';
import { RadioGroup } from '@pebble/components/radio-group/radio-group';
import type { RadioOption } from '@pebble/components/radio-group/radio-option';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { TextArea } from '@pebble/components/text-area/text-area';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import { Intent } from '@pebble/core/intent';
import type { AutoReply } from '@shared/mail/mailbox-settings/auto-reply';
import { AutoReplyAudience } from '@shared/mail/mailbox-settings/auto-reply-audience';
import type { AutoReplyLoad } from '@shared/mail/mailbox-settings/auto-reply-load';
import { AutoReplyState } from '@shared/mail/mailbox-settings/auto-reply-state';
import { checkAutoReply } from '@shared/mail/mailbox-settings/check-auto-reply';
import { MailboxSettingsOutcome } from '@shared/mail/mailbox-settings/mailbox-settings-outcome';
import type { MailboxSettingsResult } from '@shared/mail/mailbox-settings/mailbox-settings-result';
import { MailboxSettingsStatus } from '@shared/mail/mailbox-settings/mailbox-settings-status';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import type { AutoReplyFormControls } from './auto-reply-form-controls';
import { fromLocalDateTimeText } from './from-local-date-time-text';
import type { MailboxDialogData } from './mailbox-dialog-data';
import { MailboxDialogResult } from './mailbox-dialog-result';
import { serviceNameOf } from './service-name-of';
import { toLocalDateTimeText } from './to-local-date-time-text';

/**
 * Sets an account's out-of-office reply at its service: off, on, or between two times, with the
 * message (and for Outlook, a different one for people outside the organisation).
 */
@Component({
  selector: 'app-auto-reply-dialog',
  imports: [ReactiveFormsModule, Button, DialogShell, Notice, RadioGroup, Select, TextArea, TextField],
  templateUrl: './auto-reply-dialog.html',
  styleUrl: './auto-reply-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AutoReplyDialog implements OnInit {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly dateTime: TextFieldType = TextFieldType.DateTimeLocal;
  protected readonly scheduled: string = AutoReplyState.Scheduled;
  protected readonly off: string = AutoReplyState.Off;
  protected readonly organisation: string = AutoReplyAudience.Organisation;
  protected readonly heading: string;
  protected readonly serviceName: string;
  protected readonly stateOptions: ReadonlyArray<RadioOption> = [
    { value: AutoReplyState.Off, label: 'Off' },
    { value: AutoReplyState.On, label: 'On', hint: 'Until you turn it off' },
    { value: AutoReplyState.Scheduled, label: 'Only between two times' },
  ];
  protected readonly audienceOptions: ReadonlyArray<SelectOption> = [
    { value: AutoReplyAudience.Everyone, label: 'Everyone who writes' },
    { value: AutoReplyAudience.Contacts, label: 'Only people in my contacts' },
    { value: AutoReplyAudience.Organisation, label: 'Only people in my organisation' },
  ];
  protected readonly load: WritableSignal<AutoReplyLoad | undefined> = signal<AutoReplyLoad | undefined>(undefined);
  protected readonly failure: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly isSaving: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly form: FormGroup<AutoReplyFormControls>;
  protected readonly state: Signal<string>;
  protected readonly audience: Signal<string>;

  public constructor(
    formBuilder: NonNullableFormBuilder,
    @Inject(DIALOG_DATA) private readonly data: MailboxDialogData,
    private readonly dialogRef: DialogRef<MailboxDialogResult>,
    private readonly bridge: OrbitBridge,
    private readonly pendingTasks: PendingTasks,
  ) {
    this.heading = `Out of office for ${data.email}`;
    this.serviceName = serviceNameOf(data.provider);
    this.form = formBuilder.group<AutoReplyFormControls>({
      state: formBuilder.control<string>(AutoReplyState.Off),
      startsAt: formBuilder.control<string>(''),
      endsAt: formBuilder.control<string>(''),
      subject: formBuilder.control<string>(''),
      message: formBuilder.control<string>(''),
      externalMessage: formBuilder.control<string>(''),
      audience: formBuilder.control<string>(AutoReplyAudience.Everyone),
    });
    this.state = toSignal(this.form.controls.state.valueChanges, { initialValue: this.form.controls.state.value });
    this.audience = toSignal(this.form.controls.audience.valueChanges, {
      initialValue: this.form.controls.audience.value,
    });
  }

  public ngOnInit(): void {
    this.pendingTasks.run(async (): Promise<void> => this.read());
  }

  protected isReady(load: AutoReplyLoad): boolean {
    return load.status === MailboxSettingsStatus.Ready;
  }

  protected needsPermission(load: AutoReplyLoad): boolean {
    return load.status === MailboxSettingsStatus.NeedsPermission || load.needsPermissionToChange;
  }

  protected async save(): Promise<void> {
    const load: AutoReplyLoad | undefined = this.load();
    if (load === undefined || !this.isReady(load) || load.needsPermissionToChange || this.isSaving()) {
      return;
    }
    const autoReply: AutoReply = this.autoReplyOf(load);
    const problem: string | undefined = checkAutoReply(autoReply);
    this.failure.set(problem);
    if (problem !== undefined) {
      return;
    }
    this.isSaving.set(true);
    try {
      this.report(await this.bridge.mail.mailboxSettings.saveAutoReply({ accountId: this.data.accountId, autoReply }));
    } catch {
      this.failure.set('Orbit could not reach the service. Try again in a moment.');
    } finally {
      this.isSaving.set(false);
    }
  }

  protected reconnect(): void {
    this.dialogRef.close(MailboxDialogResult.Reconnect);
  }

  protected cancel(): void {
    this.dialogRef.close(MailboxDialogResult.Closed);
  }

  private async read(): Promise<void> {
    try {
      const load: AutoReplyLoad = await this.bridge.mail.mailboxSettings.getAutoReply({
        accountId: this.data.accountId,
      });
      if (load.autoReply !== undefined) {
        this.show(load.autoReply);
      }
      this.load.set(load);
    } catch {
      this.load.set({
        status: MailboxSettingsStatus.Failed,
        hasSubject: false,
        hasExternalMessage: false,
        needsPermissionToChange: false,
      });
    }
  }

  private show(autoReply: AutoReply): void {
    this.form.setValue({
      state: autoReply.state,
      startsAt: toLocalDateTimeText(autoReply.startsAt),
      endsAt: toLocalDateTimeText(autoReply.endsAt),
      subject: autoReply.subject ?? '',
      message: autoReply.message,
      externalMessage: autoReply.externalMessage ?? autoReply.message,
      audience: autoReply.audience,
    });
  }

  private autoReplyOf(load: AutoReplyLoad): AutoReply {
    const value: AutoReplyFormControls = this.form.controls;
    const state: AutoReplyState = this.stateOf(value.state.value);
    const isScheduled: boolean = state === AutoReplyState.Scheduled;
    const message: string = value.message.value.slice(0, 8000);
    const external: string = value.externalMessage.value.slice(0, 8000);
    return {
      state,
      startsAt: isScheduled ? fromLocalDateTimeText(value.startsAt.value) : undefined,
      endsAt: isScheduled ? fromLocalDateTimeText(value.endsAt.value) : undefined,
      message,
      externalMessage: load.hasExternalMessage ? external || message : undefined,
      subject: load.hasSubject ? value.subject.value.replace(/[\r\n]+/g, ' ').slice(0, 250) : undefined,
      audience: this.audienceOf(value.audience.value),
    };
  }

  private report(result: MailboxSettingsResult): void {
    switch (result.outcome) {
      case MailboxSettingsOutcome.Saved:
        this.dialogRef.close(MailboxDialogResult.Saved);
        return;
      case MailboxSettingsOutcome.NeedsPermission:
        this.load.update((load: AutoReplyLoad | undefined): AutoReplyLoad | undefined =>
          load === undefined ? undefined : { ...load, needsPermissionToChange: true },
        );
        return;
      case MailboxSettingsOutcome.Refused:
        this.failure.set(result.message ?? `${this.serviceName} refused the reply as written.`);
        return;
      case MailboxSettingsOutcome.Failed:
        this.failure.set(`${this.serviceName} didn’t take the change. Try again in a moment.`);
        return;
    }
  }

  private stateOf(value: string): AutoReplyState {
    const states: ReadonlyMap<string, AutoReplyState> = new Map<string, AutoReplyState>([
      [AutoReplyState.On, AutoReplyState.On],
      [AutoReplyState.Scheduled, AutoReplyState.Scheduled],
    ]);
    return states.get(value) ?? AutoReplyState.Off;
  }

  private audienceOf(value: string): AutoReplyAudience {
    const audiences: ReadonlyMap<string, AutoReplyAudience> = new Map<string, AutoReplyAudience>([
      [AutoReplyAudience.Contacts, AutoReplyAudience.Contacts],
      [AutoReplyAudience.Organisation, AutoReplyAudience.Organisation],
    ]);
    return audiences.get(value) ?? AutoReplyAudience.Everyone;
  }
}
