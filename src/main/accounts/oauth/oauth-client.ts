import type { ZodSafeParseResult } from 'zod';

import { formBody } from '../../net/form-body';
import type { HttpClient } from '../../net/http-client';
import { HttpMethod } from '../../net/http-method';
import type { HttpResponse } from '../../net/http-response';
import { parseJsonBody } from '../../net/parse-json-body';
import { UnexpectedResponseError } from '../../net/unexpected-response-error';
import type { OAuthErrorResponseDto } from './oauth-error-response-dto';
import { oauthErrorResponseSchema } from './oauth-error-response-schema';
import { OAuthGrantRefusedError } from './oauth-grant-refused-error';
import type { OAuthProviderConfig } from './oauth-provider-config';
import { OAuthTokenMapper } from './oauth-token-mapper';
import type { OAuthTokenResponseDto } from './oauth-token-response-dto';
import { oauthTokenResponseSchema } from './oauth-token-response-schema';
import type { OAuthTokens } from './oauth-tokens';

/**
 * Talks to a provider's token endpoint: redeems sign-in codes, refreshes tokens and revokes them.
 * Error messages name the OAuth error code only, never a token or the provider's description.
 */
export class OAuthClient {
  private readonly mapper: OAuthTokenMapper = new OAuthTokenMapper();

  public constructor(
    private readonly http: HttpClient,
    private readonly now: () => number,
  ) {}

  public async exchangeCode(
    config: OAuthProviderConfig,
    code: string,
    verifier: string,
    redirectUri: string,
  ): Promise<OAuthTokens> {
    return this.requestTokens(
      config,
      {
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        code_verifier: verifier,
        scope: config.scopes.join(' '),
      },
      undefined,
    );
  }

  public async refresh(config: OAuthProviderConfig, refreshToken: string): Promise<OAuthTokens> {
    const fields: Record<string, string> = { grant_type: 'refresh_token', refresh_token: refreshToken };
    if (config.scopeOnRefresh) {
      fields['scope'] = config.scopes.join(' ');
    }
    return this.requestTokens(config, fields, refreshToken);
  }

  /**
   * Revokes a token where the provider supports it (RFC 7009). Best effort: the tokens are deleted
   * from the computer whatever the answer.
   * @param config The provider.
   * @param token The refresh token.
   * @returns Returns `true` when the provider confirmed.
   */
  public async revoke(config: OAuthProviderConfig, token: string): Promise<boolean> {
    if (config.revokeUrl === undefined) {
      return false;
    }
    const response: HttpResponse = await this.http.send({
      method: HttpMethod.Post,
      url: config.revokeUrl,
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: formBody({ token, client_id: config.clientId }),
    });
    return response.status === 200;
  }

  private async requestTokens(
    config: OAuthProviderConfig,
    fields: Readonly<Record<string, string>>,
    previousRefreshToken: string | undefined,
  ): Promise<OAuthTokens> {
    const clientFields: Record<string, string> = { client_id: config.clientId };
    if (config.clientSecret !== undefined) {
      clientFields['client_secret'] = config.clientSecret;
    }
    const response: HttpResponse = await this.http.send({
      method: HttpMethod.Post,
      url: config.tokenUrl,
      headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
      body: formBody({ ...clientFields, ...fields }),
    });
    if (response.status >= 400) {
      const code: string | undefined = this.errorCode(response);
      if (code === 'invalid_grant') {
        throw new OAuthGrantRefusedError('The provider refused the sign-in grant (invalid_grant).');
      }
      throw new UnexpectedResponseError(
        `The token request failed${code === undefined ? '' : ` (${code})`}.`,
        response.status,
      );
    }
    const dto: OAuthTokenResponseDto = parseJsonBody(response, oauthTokenResponseSchema, 'token response');
    return this.mapper.toTokens(dto, this.now(), previousRefreshToken);
  }

  private errorCode(response: HttpResponse): string | undefined {
    try {
      const json: unknown = JSON.parse(response.body);
      const result: ZodSafeParseResult<OAuthErrorResponseDto> = oauthErrorResponseSchema.safeParse(json);
      return result.success && /^[a-z_]+$/.test(result.data.error) ? result.data.error : undefined;
    } catch {
      return undefined;
    }
  }
}
