import type { OAuthTokenResponseDto } from './oauth-token-response-dto';
import type { OAuthTokens } from './oauth-tokens';
import { SignInFailedError } from './sign-in-failed-error';

/** Treat a token as expired a minute early, so it never runs out in the middle of a request. */
const expiryMarginMilliseconds: number = 60_000;

/**
 * Turns a token endpoint's answer into {@link OAuthTokens}.
 */
export class OAuthTokenMapper {
  /**
   * @param dto The checked answer.
   * @param now The time it arrived, in milliseconds since the epoch.
   * @param previousRefreshToken The refresh token used, kept when the provider does not rotate it.
   * @returns Returns the tokens.
   * @throws SignInFailedError when there is no refresh token to keep the user signed in.
   */
  public toTokens(dto: OAuthTokenResponseDto, now: number, previousRefreshToken: string | undefined): OAuthTokens {
    const refreshToken: string | undefined = dto.refreshToken ?? previousRefreshToken;
    if (refreshToken === undefined) {
      throw new SignInFailedError('The provider did not let Orbit stay signed in (no refresh token).');
    }
    return {
      accessToken: dto.accessToken,
      refreshToken,
      expiresAt: now + dto.expiresIn * 1000 - expiryMarginMilliseconds,
      scope: dto.scope ?? '',
      idToken: dto.idToken,
    };
  }
}
