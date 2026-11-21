import type { DownloadPrompt } from './download-prompt';

/**
 * The question asked before a dangerous download is kept.
 * @param fileName The download's file name.
 * @returns Returns the prompt.
 */
export function keepPrompt(fileName: string): DownloadPrompt {
  return {
    message: `Keep “${fileName}”?`,
    detail:
      'This kind of file can run programs or install software on your Mac. Keep it only if you trust where it came from.',
    confirmLabel: 'Keep',
  };
}
