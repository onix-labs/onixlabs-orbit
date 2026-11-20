/**
 * The wire format a connection speaks. Every preset is one of these three.
 */
export enum AiProviderKind {
  /** Anthropic's Messages API. */
  Anthropic = 'anthropic',
  /** The Chat Completions format OpenAI, Gemini, xAI, DeepSeek and many others offer. */
  OpenAiCompatible = 'openai-compatible',
  /** Ollama on the user's own computer, through its OpenAI-compatible endpoint. */
  Ollama = 'ollama',
}
