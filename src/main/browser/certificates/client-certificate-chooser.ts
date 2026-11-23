/** A certificate of the user's a site may ask for, as Electron lists it. */
export interface ClientCertificate {
  readonly subjectName: string;
  readonly issuerName: string;
  readonly fingerprint: string;
}

/** Asks the user which certificate to send a site, if any. */
export type ClientCertificatePrompt = (
  host: string,
  certificates: ReadonlyArray<ClientCertificate>,
) => Promise<ClientCertificate | undefined>;

/**
 * Answers a site asking for one of the user's own certificates (a work or bank sign-in). Electron
 * would send the first in the store without asking, telling the site who the user is; Orbit asks
 * instead, offering "Don't Send" too, and remembers the answer for the site until Orbit quits.
 */
export class ClientCertificateChooser {
  /** By host: the fingerprint chosen, or `null` for "Don't Send". */
  private readonly answers: Map<string, string | null> = new Map<string, string | null>();

  public constructor(private readonly prompt: ClientCertificatePrompt) {}

  /**
   * @param url The address asking.
   * @param certificates The user's certificates the site would take.
   * @returns Returns the one to send, or `undefined` to send none.
   */
  public async choose(
    url: string,
    certificates: ReadonlyArray<ClientCertificate>,
  ): Promise<ClientCertificate | undefined> {
    let host: string;
    try {
      host = new URL(url).host;
    } catch {
      return undefined;
    }
    if (certificates.length === 0) {
      return undefined;
    }
    const remembered: string | null | undefined = this.answers.get(host);
    if (remembered !== undefined) {
      return certificates.find((certificate: ClientCertificate): boolean => certificate.fingerprint === remembered);
    }
    const chosen: ClientCertificate | undefined = await this.prompt(host, certificates);
    this.answers.set(host, chosen?.fingerprint ?? null);
    return chosen;
  }
}
