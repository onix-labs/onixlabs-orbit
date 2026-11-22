import { maximumPromptLength, pagePromptContract } from '@shared/ipc/contracts/page-prompt-contract';
import { contextBridge, ipcRenderer } from 'electron';

// What `prompt()` was handed, as text. The page's own world may hand anything; only plain values
// become text, anything else asks with nothing.
function textOf(value: unknown): string {
  if (typeof value === 'string') {
    return value.slice(0, maximumPromptLength);
  }
  return typeof value === 'number' || typeof value === 'boolean' ? String(value) : '';
}

/**
 * Gives the page a working `prompt()`: Electron has none, so it returns `null` at once and pages
 * that ask for a line of text can't go on. The page's `prompt` asks Orbit, which shows the question
 * over the page, naming the site, and the page waits for the answer as it would in any browser
 * (only its own renderer waits; Orbit carries on).
 *
 * The one function handed to the page's world does only that; it can't reach anything else in this
 * world, and what it sends is cut to length here and checked again by the main process.
 */
export function providePrompt(): void {
  const ask: (message: unknown, value: unknown) => string | null = (
    message: unknown,
    value: unknown,
  ): string | null => {
    const answer: unknown = ipcRenderer.sendSync(pagePromptContract.channel, {
      message: textOf(message),
      value: textOf(value),
    });
    return typeof answer === 'string' ? answer : null;
  };
  contextBridge.executeInMainWorld({
    // Serialised into the page's world, so it may use nothing from this file.
    func: (askOrbit: (message: unknown, value: unknown) => string | null): void => {
      const prompt: (message?: unknown, value?: unknown) => string | null = (
        message?: unknown,
        value?: unknown,
      ): string | null => askOrbit(message, value);
      Object.defineProperty(window, 'prompt', { value: prompt, configurable: true, writable: true });
    },
    args: [ask],
  });
}
