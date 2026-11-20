/**
 * The services Orbit knows how to set up. `Custom` is any service that speaks the OpenAI format.
 */
export enum AiPreset {
  Anthropic = 'anthropic',
  OpenAi = 'openai',
  Gemini = 'gemini',
  Xai = 'xai',
  DeepSeek = 'deepseek',
  Ollama = 'ollama',
  Custom = 'custom',
}
