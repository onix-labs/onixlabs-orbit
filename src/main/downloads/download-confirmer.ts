import type { DownloadPrompt } from './download-prompt';

/**
 * Asks the user, in the main process's own dialog, before a dangerous download is kept or opened.
 * Orbit's windows show the warning too, but a click there is only a request: what a window asks
 * for could have been asked by something else running in it, so the decision is the user's here.
 */
export abstract class DownloadConfirmer {
  /**
   * Shows the question and waits for the answer.
   * @param prompt The question.
   * @returns Returns `true` only when the user chose to go ahead.
   */
  public abstract confirm(prompt: DownloadPrompt): Promise<boolean>;
}
