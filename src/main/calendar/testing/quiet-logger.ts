import { AppLogger } from '../../logging/app-logger';
import { LogLevel } from '../../logging/log-level';

/**
 * A logger that writes nowhere, for tests.
 * @returns Returns the logger.
 */
export function quietLogger(): AppLogger {
  return new AppLogger([], LogLevel.Error);
}
