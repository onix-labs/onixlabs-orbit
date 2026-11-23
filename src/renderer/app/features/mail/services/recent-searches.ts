import { Injectable, type Signal, signal, type WritableSignal } from '@angular/core';

const storageKey: string = 'orbit.mail.recent-searches';
const maximumKept: number = 8;

/**
 * The last few things the user searched mail for, kept in this window's own storage (on this
 * computer only), newest first.
 */
@Injectable({ providedIn: 'root' })
export class RecentSearches {
  public readonly list: Signal<ReadonlyArray<string>>;

  private readonly kept: WritableSignal<ReadonlyArray<string>> = signal<ReadonlyArray<string>>(this.read());

  public constructor() {
    this.list = this.kept.asReadonly();
  }

  public remember(query: string): void {
    const trimmed: string = query.trim().slice(0, 256);
    if (trimmed === '') {
      return;
    }
    const next: ReadonlyArray<string> = [
      trimmed,
      ...this.kept().filter((other: string): boolean => other.toLowerCase() !== trimmed.toLowerCase()),
    ].slice(0, maximumKept);
    this.kept.set(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Without storage the list lasts as long as the window.
    }
  }

  public clear(): void {
    this.kept.set([]);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Nothing kept to remove.
    }
  }

  private read(): ReadonlyArray<string> {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      return Array.isArray(stored)
        ? stored
            .filter((item: unknown): item is string => typeof item === 'string')
            .map((item: string): string => item.slice(0, 256))
            .slice(0, maximumKept)
        : [];
    } catch {
      return [];
    }
  }
}
