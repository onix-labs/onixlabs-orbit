import { ChangeDetectionStrategy, Component, type OnInit, signal, type WritableSignal } from '@angular/core';
import {
  type AbstractControl,
  type FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  type ValidationErrors,
} from '@angular/forms';
import { Badge } from '@pebble/components/badge/badge';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import { Icon } from '@pebble/components/icon/icon';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { TextField } from '@pebble/components/text-field/text-field';
import { Intent } from '@pebble/core/intent';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import { isHostPattern } from '@shared/browser/is-host-pattern';
import { normalizeHostPattern } from '@shared/browser/normalize-host-pattern';
import { UserAgentPreset } from '@shared/browser/user-agent-preset';
import type { UserAgentRuleEntry } from '@shared/browser/user-agent-rule-entry';
import { enumMemberOf } from '@shared/models/enum-member-of';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { userAgentPresetOptions } from './user-agent-preset-options';
import type { UserAgentRuleControls } from './user-agent-rule-controls';

/**
 * Settings › Browser › Site compatibility, from Neo's: the sites given another identity because
 * they refuse browsers they don't know. Orbit's built-in rules are listed and can be changed (and
 * changed back); the user's own can be added and removed. Pages loaded from then on get them.
 */
@Component({
  selector: 'app-site-compatibility',
  imports: [ReactiveFormsModule, Badge, Button, Card, Icon, Select, TextField],
  templateUrl: './site-compatibility.html',
  styleUrl: './site-compatibility.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteCompatibility implements OnInit {
  protected readonly rules: WritableSignal<ReadonlyArray<UserAgentRuleEntry>> = signal<
    ReadonlyArray<UserAgentRuleEntry>
  >([]);
  protected readonly presets: ReadonlyArray<SelectOption> = userAgentPresetOptions;
  protected readonly form: FormGroup<UserAgentRuleControls>;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly info: Intent = Intent.Info;

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly toasts: PebbleToasts,
    formBuilder: NonNullableFormBuilder,
  ) {
    this.form = formBuilder.group<UserAgentRuleControls>({
      host: formBuilder.control<string>('', [
        (control: AbstractControl): ValidationErrors | null =>
          isHostPattern(String(control.value)) ? null : { hostPattern: true },
      ]),
      preset: formBuilder.control<string>(UserAgentPreset.Chromium),
    });
  }

  public ngOnInit(): void {
    void this.load();
  }

  protected async choose(rule: UserAgentRuleEntry, value: string): Promise<void> {
    const preset: UserAgentPreset | undefined = enumMemberOf(Object.values(UserAgentPreset), value);
    if (preset === undefined || preset === rule.preset) {
      return;
    }
    // Choosing a built-in rule's own identity again is the same as resetting it.
    if (preset === rule.builtInPreset) {
      await this.remove(rule);
      return;
    }
    await this.keep(async (): Promise<ReadonlyArray<UserAgentRuleEntry>> =>
      this.bridge.browser.setUserAgentRule({ host: rule.host, preset }),
    );
  }

  protected async remove(rule: UserAgentRuleEntry): Promise<void> {
    await this.keep(async (): Promise<ReadonlyArray<UserAgentRuleEntry>> =>
      this.bridge.browser.removeUserAgentRule({ host: rule.host }),
    );
  }

  protected async add(): Promise<void> {
    const preset: UserAgentPreset | undefined = enumMemberOf(
      Object.values(UserAgentPreset),
      this.form.controls.preset.value,
    );
    if (this.form.invalid || preset === undefined) {
      this.form.markAllAsTouched();
      return;
    }
    const host: string = normalizeHostPattern(this.form.controls.host.value);
    const isKept: boolean = await this.keep(async (): Promise<ReadonlyArray<UserAgentRuleEntry>> =>
      this.bridge.browser.setUserAgentRule({ host, preset }),
    );
    if (isKept) {
      this.form.reset();
    }
  }

  private async load(): Promise<void> {
    try {
      this.rules.set(await this.bridge.browser.listUserAgentRules());
    } catch {
      this.toasts.show('Orbit could not read the site compatibility rules.', Intent.Danger);
    }
  }

  private async keep(change: () => Promise<ReadonlyArray<UserAgentRuleEntry>>): Promise<boolean> {
    try {
      this.rules.set(await change());
      return true;
    } catch {
      this.toasts.show('Orbit could not keep that rule.', Intent.Danger);
      return false;
    }
  }
}
