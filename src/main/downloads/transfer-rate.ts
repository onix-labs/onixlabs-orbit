// Long enough to smooth out bursty networks, short enough to follow a real change of speed.
const windowMilliseconds: number = 3000;
const minimumSpan: number = 250;

/**
 * How fast a download is going, worked out from the bytes received over the last few seconds.
 */
export class TransferRate {
  private readonly times: Array<number> = [];
  private readonly amounts: Array<number> = [];

  /**
   * Records how much had arrived at a moment.
   * @param bytes The bytes received so far.
   * @param at When, in milliseconds.
   */
  public record(bytes: number, at: number): void {
    this.times.push(at);
    this.amounts.push(bytes);
    while (this.times.length > 2 && at - (this.times[0] ?? at) > windowMilliseconds) {
      this.times.shift();
      this.amounts.shift();
    }
  }

  /** Forgets the samples, after a pause or a restart, so idle time doesn't drag the speed down. */
  public reset(): void {
    this.times.length = 0;
    this.amounts.length = 0;
  }

  public bytesPerSecond(): number {
    const firstAt: number | undefined = this.times[0];
    const lastAt: number | undefined = this.times.at(-1);
    const first: number | undefined = this.amounts[0];
    const last: number | undefined = this.amounts.at(-1);
    if (firstAt === undefined || lastAt === undefined || first === undefined || last === undefined) {
      return 0;
    }
    const span: number = lastAt - firstAt;
    return span < minimumSpan ? 0 : Math.max(0, ((last - first) / span) * 1000);
  }
}
