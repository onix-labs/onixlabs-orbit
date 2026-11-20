import { HistoryRecorder } from '../history-recorder';

/**
 * A {@link HistoryRecorder} that keeps what it was told, for tests.
 */
export class RecordingHistory extends HistoryRecorder {
  public readonly visits: Array<string> = [];
  public readonly titles: Array<string> = [];

  public visited(url: string, title: string): void {
    this.visits.push(`${url} ${title}`);
  }

  public titled(url: string, title: string): void {
    this.titles.push(`${url} ${title}`);
  }
}
