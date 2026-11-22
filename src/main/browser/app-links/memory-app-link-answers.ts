import { AppLinkAnswers } from './app-link-answers';

/**
 * {@link AppLinkAnswers} kept in memory, as a private window's are.
 */
export class MemoryAppLinkAnswers extends AppLinkAnswers {
  protected readonly allowed: Set<string> = new Set<string>();

  public isAllowed(origin: string, scheme: string): boolean {
    return this.allowed.has(this.keyOf(origin, scheme));
  }

  public async allow(origin: string, scheme: string): Promise<void> {
    this.allowed.add(this.keyOf(origin, scheme));
    await Promise.resolve();
  }

  public async clear(): Promise<void> {
    this.allowed.clear();
    await Promise.resolve();
  }

  protected keyOf(origin: string, scheme: string): string {
    return `${origin} ${scheme.toLowerCase()}`;
  }
}
