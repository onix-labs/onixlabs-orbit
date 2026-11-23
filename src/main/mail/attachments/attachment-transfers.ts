/**
 * Attachments being fetched, by the id the window gave each, so the window can cancel one.
 */
export class AttachmentTransfers {
  private readonly running: Map<string, AbortController> = new Map<string, AbortController>();

  /**
   * @param transferId The window's id for it, if it gave one.
   * @returns Returns the signal that stops it.
   */
  public begin(transferId: string | undefined): AbortSignal {
    const controller: AbortController = new AbortController();
    if (transferId !== undefined) {
      this.running.get(transferId)?.abort();
      this.running.set(transferId, controller);
    }
    return controller.signal;
  }

  public end(transferId: string | undefined): void {
    if (transferId !== undefined) {
      this.running.delete(transferId);
    }
  }

  /**
   * @param transferId The transfer.
   * @returns Returns `true` when it was running.
   */
  public cancel(transferId: string): boolean {
    const controller: AbortController | undefined = this.running.get(transferId);
    controller?.abort();
    this.running.delete(transferId);
    return controller !== undefined;
  }
}
