import { Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import type { SelectOption } from '@pebble/components/select/select-option';
import type { AiConnection } from '@shared/ai/ai-connection';
import type { AiConnectionId } from '@shared/ai/ai-connection-id';
import type { ConnectionTestResult } from '@shared/ai/connection-test-result';
import type { ModelPriceInfo } from '@shared/ai/model-price-info';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { describeModelPrice } from './describe-model-price';

/**
 * The models each connection offers and what they cost, for the model menus in a conversation
 * (the assistant page, and anywhere else a conversation is shown). The list is the one kept with
 * the connection; it is only asked of the service again when the user says so.
 */
@Injectable({ providedIn: 'root' })
export class ModelMenu {
  private readonly connectionList: WritableSignal<ReadonlyArray<AiConnection>> = signal<ReadonlyArray<AiConnection>>(
    [],
  );
  private readonly priceList: WritableSignal<ReadonlyArray<ModelPriceInfo>> = signal<ReadonlyArray<ModelPriceInfo>>([]);

  private readonly loaded: WritableSignal<boolean> = signal<boolean>(false);

  public readonly connections: Signal<ReadonlyArray<AiConnection>> = this.connectionList.asReadonly();
  /** Whether the connections have been read at least once. */
  public readonly isLoaded: Signal<boolean> = this.loaded.asReadonly();
  public readonly prices: Signal<ReadonlyArray<ModelPriceInfo>> = this.priceList.asReadonly();

  public constructor(private readonly bridge: OrbitBridge) {}

  public async load(): Promise<void> {
    const [connections, prices] = await Promise.all([
      this.bridge.ai.listConnections(),
      this.bridge.ai.listModelPrices(),
    ]);
    this.connectionList.set(connections);
    this.priceList.set(prices);
    this.loaded.set(true);
  }

  /**
   * Asks the service for the models it offers now, and keeps them.
   * @param id The connection.
   * @returns Returns what the service said, in words.
   */
  public async refresh(id: AiConnectionId): Promise<ConnectionTestResult> {
    const result: ConnectionTestResult = await this.bridge.ai.testConnection({ id });
    await this.load();
    return result;
  }

  public connection(id: AiConnectionId | undefined): AiConnection | undefined {
    return this.connectionList().find((connection: AiConnection): boolean => connection.id === id);
  }

  /**
   * The models a connection offers, each with its price or "price unknown".
   * @param id The connection.
   * @returns Returns the options for a menu.
   */
  public options(id: AiConnectionId | undefined): ReadonlyArray<SelectOption> {
    const prices: ReadonlyArray<ModelPriceInfo> = this.priceList();
    return (this.connection(id)?.models ?? []).map((model: string): SelectOption => ({
      value: model,
      label: `${model} · ${describeModelPrice(prices.find((price: ModelPriceInfo): boolean => price.model === model))}`,
    }));
  }
}
