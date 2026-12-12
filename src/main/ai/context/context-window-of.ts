import type { FamilyContextWindow } from '../catalogue/family-context-window';
import { modelCatalogue } from '../catalogue/model-catalogue';

/** What an unknown model is taken to read: small enough for most local and hosted models. */
const unknownWindow: number = 32_000;

/**
 * How many tokens a model reads at once, from the longest listed start of its name in the model
 * catalogue. Used only when the service has not reported the model's window itself.
 * @param model The model's name.
 * @returns Returns the window in tokens.
 */
export function contextWindowOf(model: string): number {
  const family: FamilyContextWindow | undefined = modelCatalogue.contextWindows
    .filter((listed: FamilyContextWindow): boolean => model.startsWith(listed.prefix))
    .sort((a: FamilyContextWindow, b: FamilyContextWindow): number => b.prefix.length - a.prefix.length)[0];
  return family?.tokens ?? unknownWindow;
}
