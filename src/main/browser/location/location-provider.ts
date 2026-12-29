import { execFile } from 'node:child_process';
import { access } from 'node:fs/promises';

import * as z from 'zod';

/** Where the Mac is, as its location service says. */
export interface Position {
  readonly latitude: number;
  readonly longitude: number;
  /** In metres. */
  readonly accuracy: number;
}

/** Why there is no location, in words for the user. */
export interface NoPosition {
  readonly refusal: string;
}

/** Where the Mac is, for a page the user lets see it. */
export abstract class LocationProvider {
  public abstract locate(): Promise<Position | NoPosition>;
}

/** A refusal for wherever Orbit has no way to the location (Windows, Linux, no helper built). */
export class UnavailableLocationProvider extends LocationProvider {
  public constructor(private readonly reason: string) {
    super();
  }

  public async locate(): Promise<NoPosition> {
    return Promise.resolve({ refusal: this.reason });
  }
}

/** The end-to-end tests' stand-in, in an unpackaged Orbit only (see the browser module). */
export class FixedLocationProvider extends LocationProvider {
  public constructor(private readonly position: Position) {
    super();
  }

  public async locate(): Promise<Position> {
    return Promise.resolve(this.position);
  }
}

const answerSchema: z.ZodType<Position | { readonly error: string }> = z.union([
  z.strictObject({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    accuracy: z.number().min(0).max(1_000_000),
  }),
  z.strictObject({ error: z.string().max(40) }),
]);

const refusals: Readonly<Record<string, string>> = {
  denied:
    'macOS doesn’t let Orbit use your location. Turn it on in System Settings › Privacy & Security › Location Services.',
  unavailable: 'Your Mac couldn’t tell where it is. Location Services may be off.',
  timeout: 'Your Mac took too long to say where it is.',
};

/**
 * {@link LocationProvider} by `orbit-location`, the helper packaged with Orbit that asks the Mac's
 * own location service (CoreLocation): nothing goes to Google or anyone else. Its answer is checked
 * before use.
 */
export class HelperLocationProvider extends LocationProvider {
  /** @param helper The helper's path, inside the app's resources. */
  public constructor(private readonly helper: string) {
    super();
  }

  public async locate(): Promise<Position | NoPosition> {
    try {
      await access(this.helper);
    } catch {
      return { refusal: 'This copy of Orbit was built without the Mac’s location service.' };
    }
    const output: string = await new Promise<string>((resolve: (text: string) => void): void => {
      execFile(this.helper, [], { timeout: 25_000, maxBuffer: 4096 }, (_error: Error | null, stdout: string): void => {
        resolve(stdout);
      });
    });
    let parsed: unknown;
    try {
      parsed = JSON.parse(output.trim());
    } catch {
      return { refusal: refusals['unavailable'] ?? '' };
    }
    const answer: z.ZodSafeParseResult<Position | { readonly error: string }> = answerSchema.safeParse(parsed);
    if (!answer.success) {
      return { refusal: refusals['unavailable'] ?? '' };
    }
    return 'error' in answer.data
      ? { refusal: refusals[answer.data.error] ?? refusals['unavailable'] ?? '' }
      : answer.data;
  }
}
