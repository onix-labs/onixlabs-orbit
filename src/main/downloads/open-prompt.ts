import type { DownloadPrompt } from './download-prompt';

/**
 * The question asked before a dangerous download is opened.
 * @param fileName The download's file name.
 * @returns Returns the prompt.
 */
export function openPrompt(fileName: string): DownloadPrompt {
  return {
    message: `Open “${fileName}”?`,
    detail:
      'This kind of file can run programs or install software on your Mac. Open it only if you trust where it came from.',
    confirmLabel: 'Open',
  };
}
