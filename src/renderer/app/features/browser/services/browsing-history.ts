import { Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import type { HistoryEntry } from '@shared/browser/history-entry';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';

const pageSize: number = 100;

/**
 * The history page's results: a search of the history, newest first, a page at a time.
 */
@Injectable()
export class BrowsingHistory {
  private readonly current: WritableSignal<ReadonlyArray<HistoryEntry>> = signal<ReadonlyArray<HistoryEntry>>([]);
  private readonly more: WritableSignal<boolean> = signal<boolean>(false);
  private text: string = '';

  public readonly entries: Signal<ReadonlyArray<HistoryEntry>> = this.current.asReadonly();
  public readonly hasMore: Signal<boolean> = this.more.asReadonly();

  public constructor(private readonly bridge: OrbitBridge) {}

  public async search(text: string): Promise<void> {
    this.text = text;
    const found: ReadonlyArray<HistoryEntry> = await this.bridge.browser.searchHistory({ text, limit: pageSize });
    this.current.set(found);
    this.more.set(found.length === pageSize);
  }

  public async loadMore(): Promise<void> {
    const oldest: HistoryEntry | undefined = this.current().at(-1);
    if (oldest === undefined) {
      return;
    }
    const found: ReadonlyArray<HistoryEntry> = await this.bridge.browser.searchHistory({
      text: this.text,
      limit: pageSize,
      before: oldest.visitedAt,
    });
    this.current.set([...this.current(), ...found]);
    this.more.set(found.length === pageSize);
  }

  public async remove(id: number): Promise<void> {
    await this.bridge.browser.removeHistoryEntry({ id });
    this.current.set(this.current().filter((entry: HistoryEntry): boolean => entry.id !== id));
  }

  public async clear(): Promise<void> {
    await this.bridge.browser.clearHistory();
    this.current.set([]);
    this.more.set(false);
  }
}
