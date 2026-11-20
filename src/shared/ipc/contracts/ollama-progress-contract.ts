import type { OllamaProgress } from '../../ai/ollama-progress';
import { ollamaProgressSchema } from '../../ai/ollama-progress-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reports progress of an Ollama install or model download.
 */
export const ollamaProgressContract: EventContract<OllamaProgress> = {
  channel: IpcChannel.AiOllamaProgress,
  payload: ollamaProgressSchema,
};
