import { modelContextWindows } from './model-context-windows';

/** What an unknown model is taken to read: small enough for most local and hosted models. */
const unknownWindow: number = 32_000;

/**
 * How many tokens a model reads at once, from the longest listed start of its name.
 * @param model The model's name.
 * @returns Returns the window in tokens.
 */
export function contextWindowOf(model: string): number {
  const prefix: string | undefined = [...modelContextWindows.keys()]
    .filter((listed: string): boolean => model.startsWith(listed))
    .sort((a: string, b: string): number => b.length - a.length)[0];
  return (prefix === undefined ? undefined : modelContextWindows.get(prefix)) ?? unknownWindow;
}
