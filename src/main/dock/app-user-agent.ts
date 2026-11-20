import { UserAgentSource } from '../browser/identity/user-agent-source';

/**
 * A docked app's User-Agent: the one its user chose, on every site it goes to (a sign-in on
 * another site must see the same browser as the app). Changes when the user chooses another.
 */
export class AppUserAgent extends UserAgentSource {
  public constructor(public current: string) {
    super();
  }

  public userAgentFor(_url: string): string {
    return this.current;
  }
}
