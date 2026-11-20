import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type OnInit,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Badge } from '@pebble/components/badge/badge';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import { Notice } from '@pebble/components/notice/notice';
import { Intent } from '@pebble/core/intent';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import type { AiConnection } from '@shared/ai/ai-connection';
import type { AiConnectionId } from '@shared/ai/ai-connection-id';
import { AiPreset } from '@shared/ai/ai-preset';
import type { ConnectionTestResult } from '@shared/ai/connection-test-result';
import { findAiPreset } from '@shared/ai/find-ai-preset';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { AiShell } from '../../components/ai-shell/ai-shell';
import { ConnectionForm } from '../../components/connection-form/connection-form';
import type { ConnectionFormValue } from '../../components/connection-form/connection-form-value';
import { OllamaPanel } from '../../components/ollama-panel/ollama-panel';

/**
 * The AI services the user connected: add one from a preset, test it (which discovers its models),
 * edit or remove it, and Ollama on this computer. Keys go to the main process and are never shown
 * again; a connection only says whether it has one.
 */
@Component({
  selector: 'app-connections-page',
  imports: [AiShell, Badge, Button, Card, ConnectionForm, Notice, OllamaPanel],
  templateUrl: './connections-page.html',
  styleUrl: './connections-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConnectionsPage implements OnInit {
  protected readonly connections: WritableSignal<ReadonlyArray<AiConnection>> = signal<ReadonlyArray<AiConnection>>([]);
  protected readonly adding: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly editingId: WritableSignal<AiConnectionId | undefined> = signal<AiConnectionId | undefined>(
    undefined,
  );
  protected readonly results: WritableSignal<ReadonlyMap<AiConnectionId, ConnectionTestResult>> = signal<
    ReadonlyMap<AiConnectionId, ConnectionTestResult>
  >(new Map<AiConnectionId, ConnectionTestResult>());
  protected readonly testing: WritableSignal<AiConnectionId | undefined> = signal<AiConnectionId | undefined>(
    undefined,
  );
  protected readonly hasOllama: Signal<boolean> = computed<boolean>((): boolean =>
    this.connections().some((connection: AiConnection): boolean => connection.preset === AiPreset.Ollama),
  );
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly success: Intent = Intent.Success;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly danger: Intent = Intent.Danger;

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly confirm: PebbleConfirm,
  ) {}

  public ngOnInit(): void {
    void this.reload();
  }

  protected presetLabel(connection: AiConnection): string {
    return findAiPreset(connection.preset).label;
  }

  protected resultFor(connection: AiConnection): ConnectionTestResult | undefined {
    return this.results().get(connection.id);
  }

  protected async add(value: ConnectionFormValue): Promise<void> {
    await this.bridge.ai.addConnection(value);
    this.adding.set(false);
    await this.reload();
  }

  protected async save(connection: AiConnection, value: ConnectionFormValue): Promise<void> {
    await this.bridge.ai.updateConnection({
      id: connection.id,
      label: value.label,
      baseUrl: value.baseUrl,
      apiKey: value.apiKey,
      models: value.models,
      defaultModel: value.defaultModel,
    });
    this.editingId.set(undefined);
    await this.reload();
  }

  protected async test(connection: AiConnection): Promise<void> {
    this.testing.set(connection.id);
    try {
      const result: ConnectionTestResult = await this.bridge.ai.testConnection({ id: connection.id });
      this.results.update(
        (
          results: ReadonlyMap<AiConnectionId, ConnectionTestResult>,
        ): ReadonlyMap<AiConnectionId, ConnectionTestResult> =>
          new Map<AiConnectionId, ConnectionTestResult>(results).set(connection.id, result),
      );
    } finally {
      this.testing.set(undefined);
    }
    await this.reload();
  }

  protected async remove(connection: AiConnection): Promise<void> {
    const confirmed: boolean = await this.confirm.ask({
      heading: `Remove ${connection.label}?`,
      message: 'Its key is deleted from this computer, and agents using it are switched off.',
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (confirmed) {
      this.connections.set(await this.bridge.ai.removeConnection({ id: connection.id }));
    }
  }

  protected async useOllama(models: ReadonlyArray<string>): Promise<void> {
    await this.bridge.ai.addConnection({
      preset: AiPreset.Ollama,
      label: 'Ollama',
      baseUrl: findAiPreset(AiPreset.Ollama).baseUrl,
      apiKey: undefined,
      models,
      defaultModel: models[0] ?? findAiPreset(AiPreset.Ollama).defaultModel,
    });
    await this.reload();
  }

  private async reload(): Promise<void> {
    this.connections.set(await this.bridge.ai.listConnections());
  }
}
