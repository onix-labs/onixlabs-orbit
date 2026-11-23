import { PopupSites } from './popup-sites';

/**
 * {@link PopupSites} kept in memory, as a private window's are.
 */
export class MemoryPopupSites extends PopupSites {
  protected readonly hosts: Set<string> = new Set<string>();

  public isAllowed(host: string): boolean {
    return this.hosts.has(host.toLowerCase());
  }

  public async allow(host: string): Promise<void> {
    this.hosts.add(host.toLowerCase());
    await Promise.resolve();
  }

  public async clear(): Promise<void> {
    this.hosts.clear();
    await Promise.resolve();
  }
}
