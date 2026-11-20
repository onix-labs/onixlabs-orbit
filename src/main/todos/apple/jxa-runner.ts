/**
 * Runs a JavaScript for Automation script, behind an abstraction so the Apple Reminders provider is
 * tested without a Mac. The script never contains data: its input goes in as one JSON argument,
 * so nothing a to-do says can become code.
 */
export abstract class JxaRunner {
  /**
   * @param script The script, whose `run(argv)` reads `JSON.parse(argv[0])` and returns JSON text.
   * @param input The script's input.
   * @returns Returns what the script printed.
   */
  public abstract run(script: string, input: unknown): Promise<string>;
}
