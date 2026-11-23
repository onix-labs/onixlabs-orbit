import type { ConnectionSecurity } from './connection-security';

/**
 * One mail server: where it is, and how the connection is protected.
 */
export interface ServerEndpoint {
  readonly host: string;
  readonly port: number;
  readonly security: ConnectionSecurity;
}
