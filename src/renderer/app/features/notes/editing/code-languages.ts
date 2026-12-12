import { LanguageDescription } from '@codemirror/language';

let languages: ReadonlyArray<LanguageDescription> | undefined = undefined;
let loading: Promise<void> | undefined = undefined;
const waiting: Set<() => void> = new Set<() => void>();

/**
 * The language of a fenced code block, for colouring it, by the name after its opening fence
 * (```ts, ```python). The list of languages is loaded the first time a fence asks, so it is not in
 * the window's startup code; each language's own parser then loads when first needed.
 * @param info The name after the fence.
 * @param loaded Called once the list has loaded, if it had not yet, so the note can be coloured again.
 * @returns Returns the language, or `null` when there is none by that name (or the list is loading).
 */
export function codeLanguageFor(info: string, loaded: () => void): LanguageDescription | null {
  if (languages !== undefined) {
    return LanguageDescription.matchLanguageName(languages, info, true);
  }
  waiting.add(loaded);
  loading ??= import('@codemirror/language-data').then(
    (module: typeof import('@codemirror/language-data')): void => {
      languages = module.languages;
      const callbacks: ReadonlyArray<() => void> = [...waiting];
      waiting.clear();
      for (const callback of callbacks) {
        callback();
      }
    },
    (): void => {
      // Without the list, code stays uncoloured; the next fence tries again.
      loading = undefined;
    },
  );
  return null;
}

/**
 * Forgets a callback given to {@link codeLanguageFor}, when its editor closes before the list loads.
 * @param loaded The callback.
 */
export function stopWaitingForLanguages(loaded: () => void): void {
  waiting.delete(loaded);
}
