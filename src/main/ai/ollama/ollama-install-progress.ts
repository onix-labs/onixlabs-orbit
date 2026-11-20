/**
 * Receives progress through an Ollama install: a stage in words, and bytes for the download.
 */
export type OllamaInstallProgress = (stage: string, completed: number, total: number) => void;
