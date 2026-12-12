import {
  ChangeDetectionStrategy,
  Component,
  computed,
  output,
  type OutputEmitterRef,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import { Checkbox } from '@pebble/components/checkbox/checkbox';
import { Notice } from '@pebble/components/notice/notice';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { TextArea } from '@pebble/components/text-area/text-area';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import { Intent } from '@pebble/core/intent';
import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AgentSummary } from '@shared/ai/agent-summary';
import type { AiConnection } from '@shared/ai/ai-connection';
import type { AiConnectionId } from '@shared/ai/ai-connection-id';
import { AiPreset } from '@shared/ai/ai-preset';
import type { AiPresetInfo } from '@shared/ai/ai-preset-info';
import { aiPresets } from '@shared/ai/ai-presets';
import type { ConnectionTestResult } from '@shared/ai/connection-test-result';
import { findAiPreset } from '@shared/ai/find-ai-preset';

import { AppPath } from '../../../../app-path';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { AiPath } from '../../ai-path';
import { toPartName } from '../../services/to-part-name';
import type { FirstQuestion } from './first-question';
import type { SetupGuideControls } from './setup-guide-controls';
import { SetupStep } from './setup-step';

// "Other" needs an address and is set up in AI connections; the guide keeps to the named services.
const offered: ReadonlyArray<AiPresetInfo> = aiPresets.filter(
  (info: AiPresetInfo): boolean => info.preset !== AiPreset.Custom,
);
const steps: ReadonlyArray<SetupStep> = [SetupStep.Service, SetupStep.Connect, SetupStep.Agents, SetupStep.Ask];

/**
 * The assistant's first-run setup: choose a service (or Ollama on this computer), paste its key,
 * test it, choose which agents to switch on, and ask a first question. Everything it does is what
 * the AI connections and Agents pages do, so it can be left at any step and finished there.
 */
@Component({
  selector: 'app-setup-guide',
  imports: [Button, Card, Checkbox, Notice, ReactiveFormsModule, RouterLink, Select, TextArea, TextField],
  templateUrl: './setup-guide.html',
  styleUrl: './setup-guide.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SetupGuide {
  /** The first question, once the user asks it. */
  public readonly asked: OutputEmitterRef<FirstQuestion> = output<FirstQuestion>();
  /** The user left the setup, finished or not. */
  public readonly closed: OutputEmitterRef<void> = output();

  protected readonly steps: typeof SetupStep = SetupStep;
  protected readonly step: WritableSignal<SetupStep> = signal<SetupStep>(SetupStep.Service);
  protected readonly stepNumber: Signal<number> = computed<number>((): number => steps.indexOf(this.step()) + 1);
  protected readonly stepCount: number = steps.length;
  protected readonly preset: WritableSignal<AiPresetInfo> = signal<AiPresetInfo>(findAiPreset(AiPreset.Anthropic));
  protected readonly connectionId: WritableSignal<AiConnectionId | undefined> = signal<AiConnectionId | undefined>(
    undefined,
  );
  protected readonly result: WritableSignal<ConnectionTestResult | undefined> = signal<
    ConnectionTestResult | undefined
  >(undefined);
  protected readonly isBusy: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly error: WritableSignal<string> = signal<string>('');
  protected readonly agents: WritableSignal<ReadonlyArray<AgentSummary>> = signal<ReadonlyArray<AgentSummary>>([]);
  protected readonly chosen: WritableSignal<ReadonlySet<OrbitPartName>> = signal<ReadonlySet<OrbitPartName>>(
    new Set<OrbitPartName>(),
  );
  protected readonly agentOptions: Signal<ReadonlyArray<SelectOption>> = computed<ReadonlyArray<SelectOption>>(
    (): ReadonlyArray<SelectOption> =>
      this.agents()
        .filter((agent: AgentSummary): boolean => this.chosen().has(agent.part))
        .map((agent: AgentSummary): SelectOption => ({ value: agent.part, label: agent.name })),
  );
  protected readonly presetOptions: ReadonlyArray<SelectOption> = offered.map((info: AiPresetInfo): SelectOption => ({
    value: info.preset,
    label: info.label,
  }));
  protected readonly isOllama: Signal<boolean> = computed<boolean>(
    (): boolean => this.preset().preset === AiPreset.Ollama,
  );
  protected readonly connectionsLink: ReadonlyArray<string> = ['/', AppPath.Assistant, AiPath.Connections];
  protected readonly form: FormGroup<SetupGuideControls>;
  protected readonly password: TextFieldType = TextFieldType.Password;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly success: Intent = Intent.Success;
  protected readonly danger: Intent = Intent.Danger;

  public constructor(
    private readonly bridge: OrbitBridge,
    formBuilder: NonNullableFormBuilder,
  ) {
    this.form = formBuilder.group<SetupGuideControls>({
      preset: formBuilder.control<string>(AiPreset.Anthropic),
      apiKey: formBuilder.control<string>(''),
      agent: formBuilder.control<string>(''),
      question: formBuilder.control<string>(''),
    });
  }

  protected async chooseService(): Promise<void> {
    const info: AiPresetInfo =
      offered.find((each: AiPresetInfo): boolean => {
        const preset: string = each.preset;
        return preset === this.form.controls.preset.value;
      }) ?? findAiPreset(AiPreset.Anthropic);
    const id: AiConnectionId | undefined = this.connectionId();
    // Going back and choosing another service replaces the connection made for the first.
    if (id !== undefined && info.preset !== this.preset().preset) {
      await this.bridge.ai.removeConnection({ id });
      this.connectionId.set(undefined);
      this.result.set(undefined);
    }
    this.preset.set(info);
    this.error.set('');
    this.step.set(SetupStep.Connect);
  }

  protected back(): void {
    this.error.set('');
    this.step.set(steps[Math.max(0, steps.indexOf(this.step()) - 1)] ?? SetupStep.Service);
  }

  protected async connect(): Promise<void> {
    const info: AiPresetInfo = this.preset();
    const key: string = this.form.controls.apiKey.value.trim();
    if (info.needsKey && key === '' && this.connectionId() === undefined) {
      this.error.set(`Paste the key for ${info.label}. ${info.keyHint}`);
      return;
    }
    this.error.set('');
    this.result.set(undefined);
    this.isBusy.set(true);
    try {
      const id: AiConnectionId = await this.save(info, key === '' ? undefined : key);
      this.form.controls.apiKey.setValue('');
      this.result.set(await this.bridge.ai.testConnection({ id }));
    } catch {
      this.error.set('Orbit could not save the connection. Try again, or set it up in AI connections.');
    } finally {
      this.isBusy.set(false);
    }
  }

  protected async toAgents(): Promise<void> {
    const agents: ReadonlyArray<AgentSummary> = await this.bridge.ai.listAgents();
    this.agents.set(agents);
    this.chosen.set(new Set<OrbitPartName>(agents.map((agent: AgentSummary): OrbitPartName => agent.part)));
    this.step.set(SetupStep.Agents);
  }

  protected isChosen(part: OrbitPartName): boolean {
    return this.chosen().has(part);
  }

  protected toggle(part: OrbitPartName, isOn: boolean): void {
    const next: Set<OrbitPartName> = new Set<OrbitPartName>(this.chosen());
    if (isOn) {
      next.add(part);
    } else {
      next.delete(part);
    }
    this.chosen.set(next);
  }

  protected async switchOn(): Promise<void> {
    const connectionId: AiConnectionId | undefined = this.connectionId();
    const chosen: ReadonlyArray<AgentSummary> = this.agents().filter((agent: AgentSummary): boolean =>
      this.chosen().has(agent.part),
    );
    if (connectionId === undefined || chosen.length === 0) {
      this.error.set('Choose at least one agent to switch on.');
      return;
    }
    this.error.set('');
    this.isBusy.set(true);
    try {
      await Promise.all(
        chosen.map(async (agent: AgentSummary): Promise<AgentSummary> =>
          this.bridge.ai.updateAgent({
            part: agent.part,
            enabled: true,
            connectionId,
            model: undefined,
            backgroundModel: undefined,
          }),
        ),
      );
    } finally {
      this.isBusy.set(false);
    }
    this.form.controls.agent.setValue(chosen[0]?.part ?? '');
    this.step.set(SetupStep.Ask);
  }

  protected ask(): void {
    const text: string = this.form.controls.question.value.trim();
    const first: AgentSummary | undefined = this.agents().find((agent: AgentSummary): boolean =>
      this.chosen().has(agent.part),
    );
    if (text === '' || first === undefined) {
      this.error.set('Type a question for the agent.');
      return;
    }
    this.asked.emit({ agent: toPartName(this.form.controls.agent.value, first.part), text });
  }

  private async save(info: AiPresetInfo, apiKey: string | undefined): Promise<AiConnectionId> {
    const id: AiConnectionId | undefined = this.connectionId();
    if (id === undefined) {
      const added: AiConnection = await this.bridge.ai.addConnection({
        preset: info.preset,
        label: info.label,
        baseUrl: info.baseUrl,
        apiKey,
        models: info.models,
        defaultModel: info.defaultModel,
      });
      this.connectionId.set(added.id);
      return added.id;
    }
    if (apiKey !== undefined) {
      // A key typed again after a failed test replaces the one saved with the connection.
      const current: AiConnection | undefined = (await this.bridge.ai.listConnections()).find(
        (connection: AiConnection): boolean => connection.id === id,
      );
      await this.bridge.ai.updateConnection({
        id,
        label: current?.label ?? info.label,
        baseUrl: current?.baseUrl ?? info.baseUrl,
        apiKey,
        models: current?.models ?? info.models,
        defaultModel: current?.defaultModel ?? info.defaultModel,
      });
    }
    return id;
  }
}
