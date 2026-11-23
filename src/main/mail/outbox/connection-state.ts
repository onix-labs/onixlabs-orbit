/**
 * Whether the mail services can be reached, as the last attempt found: offline after a request that
 * couldn't connect, online again after one that did. Tells its listener when that changes.
 */
export class ConnectionState {
  private offline: boolean = false;
  private readonly listeners: Array<() => void> = [];

  public get isOffline(): boolean {
    return this.offline;
  }

  public onChange(listener: () => void): void {
    this.listeners.push(listener);
  }

  public markOffline(): void {
    this.set(true);
  }

  public markOnline(): void {
    this.set(false);
  }

  private set(offline: boolean): void {
    if (offline === this.offline) {
      return;
    }
    this.offline = offline;
    for (const listener of this.listeners) {
      listener();
    }
  }
}
