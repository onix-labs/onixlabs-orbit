import { HistoryRecorder } from './history-recorder';

/**
 * The {@link HistoryRecorder} of a private window: it forgets everything.
 */
export class NoHistoryRecorder extends HistoryRecorder {
  public visited(_url: string, _title: string): void {
    // Private windows keep no history.
  }

  public titled(_url: string, _title: string): void {
    // Private windows keep no history.
  }
}
