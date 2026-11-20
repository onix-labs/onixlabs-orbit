/**
 * Runs something later. Behind an abstraction so the sync schedule is tested without waiting.
 */
export abstract class SyncTimer {
  /**
   * @param milliseconds How long to wait.
   * @param run What to run.
   * @returns Returns a function that cancels it.
   */
  public abstract after(milliseconds: number, run: () => void): () => void;
}
