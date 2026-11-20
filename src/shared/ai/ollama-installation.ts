/**
 * Where the Ollama program on this computer came from.
 */
export enum OllamaInstallation {
  /** The user installed it. */
  System = 'system',
  /** Orbit installed its own copy. */
  Managed = 'managed',
  Absent = 'absent',
}
